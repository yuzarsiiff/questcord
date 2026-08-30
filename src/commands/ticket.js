const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionsBitField } = require('discord.js');
const { Ticket } = require('../database/db');

module.exports = {
  data: new SlashCommandBuilder().setName('ticket').setDescription('🎫 Destek bilet sistemi').addSubcommand(cmd => cmd.setName('setup').setDescription('⚙️ Bilet sistemini kur').addChannelOption(o => o.setName('kategori').setDescription('Biletlerin açılacağı kategori').setRequired(true)).addChannelOption(o => o.setName('log').setDescription('Bilet log kanalı').setRequired(false))).addSubcommand(cmd => cmd.setName('open').setDescription('🎫 Yeni bilet aç').addStringOption(o => o.setName('konu').setDescription('Bilet konusu').setRequired(true))).addSubcommand(cmd => cmd.setName('close').setDescription('🔒 Bileti kapat')).addSubcommand(cmd => cmd.setName('stats').setDescription('📊 Bilet istatistikleri')),

  async execute(interaction) {
    const { guild, channel, user, member } = interaction;
    const sub = interaction.options.getSubcommand();
    const isAdmin = member?.permissions?.has('ManageGuild');

    // === SETUP ===
    if (sub === 'setup') {
      if (!isAdmin) return interaction.reply({ content: '❌ Sadece yöneticiler.', flags: 64 });
      const category = interaction.options.getChannel('kategori');
      const logChannel = interaction.options.getChannel('log');

      const embed = new EmbedBuilder().setColor(0x5865F2).setTitle('🎫 Destek Bileti').setDescription('Bir sorununuz veya talebiniz mi var? Aşağıdaki butona tıklayarak bilet açabilirsiniz!').addFields({ name: '📌 Kurallar', value: '• Bileti açıkken saygılı olun\n• Gereksiz bilet açmayın\n• Sorununuz çözülünce bileti kapatın', inline: false });

      const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setLabel('🎫 Bilet Aç').setStyle(ButtonStyle.Primary).setCustomId('ticket_open'));

      await channel.send({ embeds: [embed], components: [row] });
      await interaction.reply({ content: `✅ Bilet sistemi ${channel} kanalına kuruldu!`, flags: 64 });
    }

    // === OPEN ===
    if (sub === 'open') {
      const existing = await Ticket.findOne({ guildId: guild.id, userId: user.id, status: 'open' });
      if (existing) return interaction.reply({ content: `❌ Zaten açık bir biletiniz var: <#${existing.channelId}>`, flags: 64 });

      const topic = interaction.options.getString('konu');
      const category = guild.channels.cache.find(c => c.type === ChannelType.GuildCategory && c.name.toLowerCase().includes('bilet')) ||
        await guild.channels.create({ name: '🎫 Biletler', type: ChannelType.GuildCategory });

      const ticketChannel = await guild.channels.create({
        name: `bilet-${user.username}`,
        type: ChannelType.GuildText,
        parent: category.id,
        topic: `${user.tag}: ${topic}`,
        permissionOverwrites: [
          { id: guild.roles.everyone, deny: [PermissionsBitField.Flags.ViewChannel] },
          { id: user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] },
          { id: member?.roles?.highest?.id || guild.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] }
        ]
      });

      await Ticket.create({ guildId: guild.id, userId: user.id, channelId: ticketChannel.id, topic, status: 'open' });

      const embed = new EmbedBuilder().setColor(0x57F287).setTitle('🎫 Biletiniz Açıldı!').setDescription(`**Konu:** ${topic}\n\nBir yetkili en kısa sürede size yardımcı olacak.\n\n🔒 Bileti kapatmak için: \`/ticket close\``).setFooter({ text: `Bilet ID: ${user.id}` });

      await ticketChannel.send({ content: `<@${user.id}>`, embeds: [embed], components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setLabel('🔒 Bileti Kapat').setStyle(ButtonStyle.Danger).setCustomId('ticket_close'))] });
      return interaction.reply({ content: `✅ Biletiniz açıldı: ${ticketChannel}`, flags: 64 });
    }

    // === CLOSE ===
    if (sub === 'close') {
      const ticket = await Ticket.findOne({ guildId: guild.id, userId: user.id, channelId: channel.id, status: 'open' });
      if (!ticket && !isAdmin) return interaction.reply({ content: '❌ Bu kanal bir bilet değil veya yetkiniz yok.', flags: 64 });

      if (ticket) {
        ticket.status = 'closed';
        await ticket.save();
      }
      await channel.send('🔒 Bilet kapatılıyor...');
      setTimeout(() => channel.delete().catch(() => {}), 2000);
      return interaction.reply({ content: '🔒 Bilet kapatılıyor...', flags: 64 });
    }

    // === STATS ===
    if (sub === 'stats') {
      const tickets = await Ticket.find({ guildId: guild.id });
      const open = tickets.filter(t => t.status === 'open').length;
      const closed = tickets.filter(t => t.status === 'closed').length;
      const embed = new EmbedBuilder().setColor(0x5865F2).setTitle('📊 Bilet İstatistikleri').addFields(
        { name: '📋 Toplam', value: `${tickets.length}`, inline: true },
        { name: '🟢 Açık', value: `${open}`, inline: true },
        { name: '🔴 Kapalı', value: `${closed}`, inline: true }
      );
      return interaction.reply({ embeds: [embed] });
    }
  }
};