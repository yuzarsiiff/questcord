const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { GuildConfig } = require('../database/db');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('referral')
    .setDescription('🎁 Referral System - Invite friends and earn rewards!')
    .addSubcommand(cmd => cmd.setName('info').setDescription('ℹ️ Referral Program Info'))
    .addSubcommand(cmd => cmd.setName('stats').setDescription('📊 Your Referral Stats'))
    .addSubcommand(cmd => cmd.setName('claim').setDescription('💰 Claim Your Rewards')),

  async execute(interaction) {
    const { user, guildId } = interaction;
    const sub = interaction.options.getSubcommand();

    // Referral system embeds
    const infoEmbed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle('🎁 Refer Friends & Earn Rewards!')
      .setDescription(
        'Recommend QuestCord to your friends and **win rewards for each one!**\n\n' +
        '**How It Works?**\n' +
        '1. Get your special referral link with the `/referral link` command\n' +
        '2. Share the link with your friends\n' +
        '3. Your friend clicks the link and adds the bot to their server\n' +
        '4. **You instantly win a reward!**\n\n' +
        '**Reward Table:**\n' +
        '• 🟢 Each new server: **+1000 QC**\n' +
        '• 🔵 5 servers: **+1 Month Premium** (Pro plan)\n' +
        '• 💜 15 servers: **+1 Month Premium** (Enterprise plan)\n' +
        '• 👑 50 servers: **+LIFETIME PREMIUM!**'
      )
      .addFields(
        { name: '💡 Tip', value: 'The more friends you invite, the more rewards you earn!', inline: false },
        { name: '📢 Rules', value: '• Fake/your own servers do not count\n• Each server only counts once\n• 7/24 active bot required', inline: false }
      )
      .setFooter({ text: 'QuestCord • Refer friends, earn rewards!' })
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
      const nextReward = userReferrals.length < 5 ? 5 - userReferrals.length : userReferrals.length < 15 ? 15 - userReferrals.length : userReferrals.length < 50 ? 50 - userReferrals.length : 0;
      const progressPercent = Math.min(100, (userReferrals.length / 50) * 100);

      let tier = '❌ None';
      if (userReferrals.length >= 50) tier = '👑 Lifetime Premium';
      else if (userReferrals.length >= 15) tier = '💜 Enterprise (1 Month)';
      else if (userReferrals.length >= 5) tier = '🔵 Pro Premium (1 Month)';
      else tier = '🟢 +1000 QC earned';

      const statsEmbed = new EmbedBuilder()
        .setColor(0xFEE75C)
        .setTitle(`📊 ${user.username} - Referral Stats`)
        .setDescription(`**${userReferrals.length}** servers invited!`)
        .addFields(
          { name: '💰 Total Earnings', value: `${totalEarnings.toLocaleString()} QC`, inline: true },
          { name: '🎁 Next Reward', value: tier, inline: true },
          { name: '📈 Next Milestone', value: `${nextReward} more server(s) needed`, inline: true },
          { name: '📊 Progress', value: `▓`.repeat(Math.floor(progressPercent / 5)) + '░'.repeat(20 - Math.floor(progressPercent / 5)) + ` ${userReferrals.length}/50`, inline: false }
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
        return interaction.reply({ content: '❌ You have not invited anyone yet! Learn how it works with `/referral info`.', flags: 64 });
      }

      // Claim buttons
      const claimEmbed = new EmbedBuilder()
        .setColor(0x57F287)
        .setTitle('💰 Claim Your Reward!')
        .setDescription(`You have invited **${userReferrals.length}** server(s)!\nYou can claim your reward from the options below.`)
        .addFields(
          { name: '🎁 Available Reward', value: `• +${userReferrals.length * 1000} QC (always)`, inline: false }
        );

      if (userReferrals.length >= 5) {
        claimEmbed.addFields({ name: '🌟 Premium Reward', value: '🔵 1 Month Pro Premium claimed! (Claimable)', inline: false });
      }
      if (userReferrals.length >= 15) {
        claimEmbed.addFields({ name: '💜 Enterprise Reward', value: '💜 1 Month Enterprise Premium claimed!', inline: false });
      }
      if (userReferrals.length >= 50) {
        claimEmbed.addFields({ name: '👑 LIFETIME Reward', value: '👑 LIFETIME PREMIUM claimed!', inline: false });
      }

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setLabel('💰 Claim QC (+' + (userReferrals.length * 1000).toLocaleString() + ')').setStyle(ButtonStyle.Success).setCustomId('claim_coins'),
        new ButtonBuilder().setLabel('🌐 Manage on Web').setStyle(ButtonStyle.Link).setURL(`https://questcord.com/dashboard/${guildId}?tab=referrals`)
      );

      return interaction.reply({ embeds: [claimEmbed], components: [row] });
    }
  }
};