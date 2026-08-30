const Stripe = require('stripe');
const { GuildConfig } = require('../database/db');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const PLANS = {
  starter: { name: 'Starter', price: 5, priceId: process.env.STRIPE_STARTER_PRICE_ID },
  pro: { name: 'Pro', price: 15, priceId: process.env.STRIPE_PRO_PRICE_ID },
  enterprise: { name: 'Enterprise', price: 50, priceId: process.env.STRIPE_ENTERPRISE_PRICE_ID }
};

/**
 * Stripe Checkout Session oluştur
 */
async function createCheckoutSession(guildId, plan, userId) {
  const planData = PLANS[plan];
  if (!planData) throw new Error('Geçersiz plan');

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    line_items: [{
      price_data: {
        currency: 'usd',
        product_data: {
          name: `QuestCord ${planData.name} Premium`,
          description: `${planData.name} plan - 30 gün premium. Sunucu: ${guildId}`
        },
        unit_amount: planData.price * 100 // cent
      },
      quantity: 1
    }],
    mode: 'payment', // tek seferlik ödeme
    success_url: `${process.env.DASHBOARD_URL}/premium/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.DASHBOARD_URL}/premium/cancel`,
    metadata: {
      guildId,
      plan,
      userId
    }
  });

  return session;
}

/**
 * Checkout session'dan ödeme durumunu al
 */
async function verifyPayment(sessionId) {
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  return {
    success: session.payment_status === 'paid',
    guildId: session.metadata?.guildId,
    plan: session.metadata?.plan,
    sessionId: session.id
  };
}

/**
 * Manuel olarak premium aktifleştir
 */
async function activatePremiumManually(guildId, plan) {
  const planData = PLANS[plan];
  if (!planData) throw new Error('Geçersiz plan');

  let tier = 'starter';
  if (plan === 'pro') tier = 'pro';
  else if (plan === 'enterprise') tier = 'enterprise';

  const config = await GuildConfig.findOneAndUpdate(
    { guildId },
    {
      $set: {
        isPremium: true,
        premiumTier: tier,
        premiumSince: new Date(),
        premiumExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        paymentMethod: 'card',
        [`premiumPerks.xpMultiplier`]: tier === 'enterprise' ? 3.0 : tier === 'pro' ? 2.0 : 1.5,
        [`premiumPerks.coinMultiplier`]: tier === 'enterprise' ? 3.0 : tier === 'pro' ? 2.0 : 1.5
      }
    },
    { upsert: true, new: true }
  );

  return config;
}

module.exports = { createCheckoutSession, verifyPayment, activatePremiumManually, PLANS };
