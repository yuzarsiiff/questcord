const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { GuildConfig } = require('../database/db');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('referral')
    .setDescription('🎁 Davet sistemi - Arkadaşlarını getir, para kazan!')
    .addSubcommand(cmd => cmd.setName('info').setDescription('ℹ️ Davet programı bilgileri'))
    .addSubcommand(cmd => cmd.setName('stats').setDescription('📊 Davet istatistiklerin'))
    .addSubcommand(cmd => cmd.setName('claim').setDescription('💰 Kazandığın ödülleri talep et')),

  async execute(interaction) {
    const { user, guildId } = interaction;
    const sub = interaction.options.getSubcommand();

    // Davet sistemi embed'leri
    const infoEmbed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle('🎁 Arkadaşını Getir, Para Kazan!')
      .setDescription(
        'QuestCord\'u arkadaşlarına öner ve **her biri için ödül kazan!**\n\n' +
        '**Nasıl Çalışır?**\n' +
        '1. `/referral link` komutuyla özel davet linkini al\n' +
        '2. Linki arkadaşlarınla paylaş\n' +
        '3. Arkadaşın linke tıklayıp botu sunucusuna eklerse\n' +
        '4. **Sen hemen ödül kazanırsın!**\n\n' +
        '**Ödül Tablosu:**\n' +
        '• 🟢 Her yeni sunucu: **+1000 QC**\n' +
        '• 🔵 5 sunucu: **+1 Ay Premium** (Pro plan)\n' +
        '• 💜 15 sunucu: **+1 Ay Premium** (Enterprise plan)\n' +
        '• 👑 50 sunucu: **+Ömür Boyu Premium!**'
      )
      .addFields(
        { name: '💡 İpucu', value: 'Ne kadar çok arkadaş davet edersen, o kadar çok ödül kazanırsın!', inline: false },
        { name: '📢 Kurallar', value: '• Sahte/kendi sunucularınız sayılmaz\n• Her sunucu sadece 1 kez sayılır\n• 7/24 aktif bot gerekli', inline: false }
      )
      .setFooter({ text: 'QuestCord • Arkadaşını getir, ödül kazan!' })
      .setTimestamp();

    if (sub === 'info') {
      return interaction.reply({ embeds: [infoEmbed] });
    }

    // Stats
    if (sub === 'stats') {
      const config = await GuildConfig.findOne({ guildId });
      const referrals = config?.referrals || [];
      const userReferrals = referrals.filter(r => r.invitedBy === user.id);
      const totalEarnings = userReferrals.length * 1000;
      const nextReward = userReferrals.length < 5 ? 5 - userReferrals.length : userReferrals.length < 15 ? 15 - userReferrals.length : 50 - userReferrals.length;
      const progressPercent = Math.min(100, (userReferrals.length / 50) * 100);

      let tier = '❌ Yok';
      if (userReferrals.length >= 50) tier = '👑 Lifetime Premium';
      else if (userReferrals.length >= 15) tier = '💜 Enterprise (1 Ay)';
      else if (userReferrals.length >= 5) tier = '🔵 Pro Premium (1 Ay)';
      else tier = '🟢 +1000 QC kazanıldı';

      const statsEmbed = new EmbedBuilder()
        .setColor(0xFEE75C)
        .setTitle(`📊 ${user.username} - Davet İstatistikleri`)
        .setDescription(`**${userReferrals.length}** sunucu davet ettin!`)
        .addFields(
          { name: '💰 Toplam Kazanç', value: `${totalEarnings.toLocaleString()} QC`, inline: true },
          { name: '🎁 Sonraki Ödül', value: tier, inline: true },
          { name: '📈 Sonraki Milestone', value: `${nextReward} sunucu daha`, inline: true },
          { name: '📊 İlerleme', value: `▓`.repeat(Math.floor(progressPercent / 5)) + '░'.repeat(20 - Math.floor(progressPercent / 5)) + ` ${userReferrals.length}/50`, inline: false }
        )
        .setTimestamp();

      return interaction.reply({ embeds: [statsEmbed] });
    }

    // Claim
    if (sub === 'claim') {
      const config = await GuildConfig.findOne({ guildId });
      const referrals = config?.referrals || [];
      const userReferrals = referrals.filter(r => r.invitedBy === user.id);

      if (userReferrals.length === 0) {
        return interaction.reply({ content: '❌ Henüz kimseyi davet etmediniz! `/referral info` ile nasıl çalıştığını öğrenin.', flags: 64 });
      }

      // Claim butonları
      const claimEmbed = new EmbedBuilder()
        .setColor(0x57F287)
        .setTitle('💰 Ödüllerini Talep Et!')
        .setDescription(`**${userReferrals.length}** davet ettiğin sunucu var!\nAşağıdan ödüllerini talep edebilirsin.`)
        .addFields(
          { name: '🎁 Kullanılabilir Ödüller', value: `• +${userReferrals.length * 1000} QC (her zaman)`, inline: false }
        );

      if (userReferrals.length >= 5) {
        claimEmbed.addFields({ name: '🌟 Premium Ödül', value: '🔵 1 Ay Pro Premium kazanıldı! (Talep edilebilir)', inline: false });
      }
      if (userReferrals.length >= 15) {
        claimEmbed.addFields({ name: '💜 Enterprise Ödül', value: '💜 1 Ay Enterprise Premium kazanıldı!', inline: false });
      }
      if (userReferrals.length >= 50) {
        claimEmbed.addFields({ name: '👑 LIFETIME Ödül', value: '👑 ÖMÜR BOYU PREMIUM kazanıldı!', inline: false });
      }

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setLabel('💰 QC Ödülünü Al (+' + (userReferrals.length * 1000).toLocaleString() + ')').setStyle(ButtonStyle.Success).setCustomId('claim_coins'),
        new ButtonBuilder().setLabel('🌐 Web\'den Yönet').setStyle(ButtonStyle.Link).setURL(`https://questcord.com/dashboard/${guildId}?tab=referrals`)
      );

      return interaction.reply({ embeds: [claimEmbed], components: [row] });
    }
  }
};