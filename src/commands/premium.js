const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { GuildConfig } = require('../database/db');

const PLANS = {
  starter: { name: 'Starter', price: 4.99, color: 0x10B981, emoji: '🟢', xp: 1.5, coin: 1.5, bonus: 500, desc: '1.5x XP, 1.5x Coin, +500 bonus, Özel Rol' },
  pro: { name: 'Pro', price: 14.99, color: 0x3B82F6, emoji: '🔵', popular: true, xp: 2, coin: 2, bonus: 2000, desc: '2x XP, 2x Coin, +2000 bonus, Analitik Panel' },
  enterprise: { name: 'Enterprise', price: 49.99, color: 0x8B5CF6, emoji: '💜', xp: 3, coin: 3, bonus: 10000, desc: '3x XP, 3x Coin, +10000 bonus, API Erişimi, Özel Logo' },
  lifetime: { name: 'Lifetime', price: 149.99, color: 0xF59E0B, emoji: '👑', xp: 5, coin: 5, bonus: 50000, desc: '5x XP, 5x Coin, +50000 bonus, Ömür Boyu Her Şey!' }
};

const WEBSITE = process.env.WEBSITE_URL || 'https://questcord.com';

module.exports = {
  data: new SlashCommandBuilder()
    .setName('premium')
    .setDescription('💎 Premium abonelik sistemi')
    .addSubcommand(cmd => cmd.setName('plans').setDescription('📋 Planları göster'))
    .addSubcommand(cmd => cmd.setName('buy').setDescription('💳 Premium satın al').addStringOption(opt => opt.setName('plan').setDescription('Plan seç').setRequired(true).addChoices(
      { name: '🟢 Starter - $4.99/ay', value: 'starter' },
      { name: '🔵 Pro - $14.99/ay', value: 'pro' },
      { name: '💜 Enterprise - $49.99/ay', value: 'enterprise' },
      { name: '👑 Lifetime - $149.99', value: 'lifetime' }
    )))
    .addSubcommand(cmd => cmd.setName('status').setDescription('📊 Premium durumu'))
    .addSubcommand(cmd => cmd.setName('compare').setDescription('📊 Planları karşılaştır')),
  async execute(interaction) {
    const { guildId, member } = interaction;
    const isAdmin = member?.permissions?.has('ManageGuild');
    if (!isAdmin) return interaction.reply({ content: '❌ Bu komutu sadece yöneticiler kullanabilir.', flags: 64 });
    const sub = interaction.options.getSubcommand();

    // === PLANS ===
    if (sub === 'plans') {
      const embed = new EmbedBuilder().setColor(0x5865F2).setTitle('💎 QuestCord Premium Planları').setDescription('Sunucunuzu güçlendirin! Her plan 30 gün geçerlidir.').setFooter({ text: 'Kart veya USDT ile ödeyin • Anında aktif • 7 gün iade garantisi' }).setTimestamp();
      for (const [k, p] of Object.entries(PLANS)) {
        embed.addFields({ name: `${p.emoji} ${p.name} — $${p.price}${k === 'lifetime' ? ' (Sürekli)' : '/ay'}${p.popular ? ' ⭐ POPÜLER' : ''}`, value: `• ${p.desc}`, inline: false });
      }
      return interaction.reply({ embeds: [embed], components: [new ActionRowBuilder().addComponents(
        new ButtonBuilder().setLabel('🌐 Web\'den Satın Al').setStyle(ButtonStyle.Link).setURL(`${WEBSITE}/premium?guildId=${guildId}`),
        new ButtonBuilder().setCustomId('premium_buy').setLabel('💳 Hemen Al!').setStyle(ButtonStyle.Primary)
      )] });
    }

    // === BUY ===
    if (sub === 'buy') {
      const planKey = interaction.options.getString('plan');
      const plan = PLANS[planKey];
      const embed = new EmbedBuilder().setColor(plan.color).setTitle(`${plan.emoji} ${plan.name} — $${plan.price}`).setDescription('Aşağıdaki butonlardan birini kullanarak ödeme yapın.').addFields(
        { name: '💰 Fiyat', value: `$${plan.price} USD`, inline: true },
        { name: '⏱️ Süre', value: planKey === 'lifetime' ? 'Ömür Boyu!' : '30 gün', inline: true },
        { name: '🌐 Ödeme', value: 'Stripe (Kart) / USDT (Kripto)', inline: false },
        { name: '📋 İçerik', value: plan.desc, inline: false }
      );
      return interaction.reply({ embeds: [embed], components: [new ActionRowBuilder().addComponents(
        new ButtonBuilder().setLabel('💳 Kart ile $' + plan.price).setStyle(ButtonStyle.Primary).setCustomId(`buy_card_${planKey}`),
        new ButtonBuilder().setLabel('🪙 USDT').setStyle(ButtonStyle.Secondary).setCustomId(`buy_crypto_${planKey}`),
        new ButtonBuilder().setLabel('🌐 Web\'den Al').setStyle(ButtonStyle.Link).setURL(`${WEBSITE}/premium?guildId=${guildId}&plan=${planKey}`)
      )] });
    }

    // === STATUS ===
    if (sub === 'status') {
      const config = await GuildConfig.findOne({ guildId });
      const isPremium = config?.isPremium || false;
      const tier = config?.premiumTier || 'free';
      const perks = config?.premiumPerks || {};
      const embed = new EmbedBuilder().setColor(isPremium ? 0xFEE75C : 0x6B7280).setTitle(`${isPremium ? '👑' : '❌'} Premium: ${tier.toUpperCase()}`).setDescription(isPremium ? '✅ Premium aboneliğiniz aktif!' : '❌ Premium aboneliğiniz yok.').addFields(
        { name: '⭐ XP', value: `${(perks.xpMultiplier || 1).toFixed(1)}x`, inline: true },
        { name: '💰 Coin', value: `${(perks.coinMultiplier || 1).toFixed(1)}x`, inline: true },
        { name: '🎁 Bonus', value: `+${perks.dailyBonusCoins || 0} QC`, inline: true },
        { name: '📅 Bitiş', value: tier === 'lifetime' ? '∞ Sonsuz' : config?.premiumExpiresAt ? new Date(config.premiumExpiresAt).toLocaleDateString('tr-TR') : '—', inline: true }
      );
      return interaction.reply({ embeds: [embed] });
    }

    // === COMPARE ===
    if (sub === 'compare') {
      const embed = new EmbedBuilder().setColor(0x5865F2).setTitle('📊 Plan Karşılaştırması').setDescription(
        '```\nPlan         XP    Coin   Bonus    Özel Rol   API    Logo\n───────────  ───   ───    ──────   ────────   ───    ───\nÜcretsiz     1x    1x     100 QC   ❌         ❌     ❌\nStarter 🟢   1.5x  1.5x   500 QC   ✅         ❌     ❌\nPro 🔵       2x    2x     2000 QC  ✅         ❌     ❌\nEnterprise💜 3x    3x     10000 QC ✅         ✅     ✅\nLifetime 👑  5x    5x     50000 QC ✅         ✅     ✅\n```'
      );
      return interaction.reply({ embeds: [embed] });
    }
  }
};