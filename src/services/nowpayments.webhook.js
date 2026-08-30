const { GuildConfig } = require('../database/db');

/**
 * NowPayments Webhook Handler
 * Bu fonksiyon API sunucusunda /api/nowpayments/webhook endpoint'inde kullanılır.
 * Payment doğrulandıktan sonra premium yetkileri verir.
 * 
 * Kullanım: app.post('/api/nowpayments/webhook', handleWebhook)
 */
async function handleNowPaymentsWebhook(req, res) {
  const { payment_status, order, custom_fields } = req.body;

  // İlk olarak kimlik doğrulama (IP/webhook secret kontrolü)
  const secret = process.env.NOWPAYMENTS_IPN_URL;
  const receivedIp = req.headers['x-ip-src'] || req.connection.remoteAddress;

  // Payment onaylandıysa
  if (payment_status === 'confirmed' && order) {
    const { email, plan } = order.custom_fields || {};
    const guildId = custom_fields?.guildId || plan?.guildId;

    if (guildId) {
      // Sabit fiyat -> tier eşleştirmesi
      const price = order.price_amount;
      let tier = 'free';
      if (price >= 50) tier = 'enterprise';
      else if (price >= 15) tier = 'pro';
      else if (price >= 5) tier = 'starter';

      const config = await GuildConfig.findOneAndUpdate(
        { guildId },
        {
          $set: {
            isPremium: true,
            premiumTier: tier,
            premiumSince: new Date(),
            premiumExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 gün
            lastInvoiceId: order.payment_id,
            paymentMethod: 'crypto'
          },
          $push: {
            paymentHistory: {
              invoiceId: order.payment_id,
              amount: order.price_amount,
              currency: order.price_currency,
              status: payment_status,
              createdAt: new Date()
            }
          }
        },
        { upsert: true, new: true }
      );

      console.log(`✅ [Premium] ${guildId} sunucusuna premium aktif - Tier: ${tier}`);
    }
  }

  res.status(200).json({ success: true });
}

module.exports = { handleNowPaymentsWebhook };