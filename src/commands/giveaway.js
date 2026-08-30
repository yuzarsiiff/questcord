const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { Giveaway } = require('../database/db');

module.exports = {
  data: new SlashCommandBuilder().setName('giveaway').setDescription('🎉 Çekiliş').addSubcommand(cmd => cmd.setName('create').setDescription('🎁 Çekiliş oluştur').addStringOption(o => o.setName('ödül').setDescription('Ödül').setRequired(true)).addIntegerOption(o => o.setName('süre').setDescription('Dakika').setRequired(true).setMinValue(1)).addIntegerOption(o => o.setName('kazanan').setDescription('Kazanansayısı').setRequired(false).setMinValue(1))).addSubcommand(cmd => cmd.setName('list').setDescription('📋 Aktif çekilişler')).addSubcommand(cmd => cmd.setName('end').setDescription('🏁 Bitir').addStringOption(o => o.setName('id').setDescription('ID').setRequired(true))),

  async execute(interaction) {
    const { guildId, channel, user, member } = interaction;
    const isAdmin = member?.permissions?.has('ManageGuild');
    const sub = interaction.options.getSubcommand();

    if (sub === 'create') {
      if (!isAdmin) return interaction.reply({ content: '❌ Sadece yöneticiler.', flags: 64 });
      const prize = interaction.options.getString('ödül');
      const mins = interaction.options.getInteger('süre');
      const winners = interaction.options.getInteger('kazanan') || 1;
      const endsAt = new Date(Date.now() + mins * 60000);
      const gw = await Giveaway.create({ guildId, channelId: channel.id, prize, winners, endsAt, participants: [], createdBy: user.id, messageId: null });

      const embed = new EmbedBuilder().setColor(0x5865F2).setTitle('🎉 ÇEKİLİŞ!').setDescription(`**${prize}**\n\n👥 ${winners} kazanacak\n⏱️ ${mins} dakika kaldı`).setFooter({ text: `ID: ${gw._id}` });
      const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setLabel('🎉 Katıl!').setStyle(ButtonStyle.Success).setCustomId(`gw_join_${gw._id}`));
      const msg = await channel.send({ content: '🎉 **YENİ ÇEKİLİŞ!** 🎉', embeds: [embed], components: [row] });
      gw.messageId = msg.id; await gw.save();
      return interaction.reply({ content: `✅ Çekiliş oluşturuldu! ${msg.url}`, flags: 64 });
    }

    if (sub === 'list') {
      const list = await Giveaway.find({ guildId, ended: false });
      if (!list.length) return interaction.reply({ content: '📭 Aktif çekiliş yok.', flags: 64 });
      const embed = new EmbedBuilder().setColor(0x5865F2).setTitle('🎉 Aktif Çekilişler');
      for (const g of list) {
        const left = Math.max(0, g.endsAt - Date.now());
        const m = Math.floor(left / 60000);
        embed.addFields({ name: `🎁 ${g.prize}`, value: `ID: \`${g._id}\` | ${g.participants.length} kişi | ${m}dk kaldı`, inline: false });
      }
      return interaction.reply({ embeds: [embed] });
    }

    if (sub === 'end') {
      if (!isAdmin) return interaction.reply({ content: '❌ Sadece yöneticiler.', flags: 64 });
      const gw = await Giveaway.findOne({ _id: interaction.options.getString('id'), guildId });
      if (!gw) return interaction.reply({ content: '❌ Bulunamadı.', flags: 64 });
      gw.ended = true; await gw.save();
      const w = gw.participants.sort(() => Math.random() - 0.5).slice(0, gw.winners);
      await channel.send(`🎉 **ÇEKİLİŞ BİTTİ!**\n\n🎁 ${gw.prize}\n\n🏆 Kazanan: ${w.map(id => `<@${id}>`).join(', ')}`);
      return interaction.reply({ content: `✅ Bitti!`, flags: 64 });
    }
  }
};