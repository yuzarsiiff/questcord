const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionsBitField } = require('discord.js');
const { Ticket } = require('../database/db');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('🎫 Support Ticket System')
    .addSubcommand(cmd => cmd.setName('setup').setDescription('⚙️ Set Up Ticket System').addChannelOption(o => o.setName('category').setDescription('Category for Ticket Creation').setRequired(true)).addChannelOption(o => o.setName('log').setDescription('Ticket Log Channel').setRequired(false)))
    .addSubcommand(cmd => cmd.setName('open').setDescription('🎫 Create New Ticket').addStringOption(o => o.setName('topic').setDescription('Ticket Topic').setRequired(true)))
    .addSubcommand(cmd => cmd.setName('close').setDescription('🔒 Close Ticket'))
    .addSubcommand(cmd => cmd.setName('stats').setDescription('📊 Ticket Statistics')),

  async execute(interaction) {
    const { guild, channel, user, member } = interaction;
    const sub = interaction.options.getSubcommand();
    const isAdmin = member?.permissions?.has('ManageGuild');

    // === SETUP ===
    if (sub === 'setup') {
      if (!isAdmin) return interaction.reply({ content: '❌ Admins only.', flags: 64 });
      const category = interaction.options.getChannel('category');
      const logChannel = interaction.options.getChannel('log');

      const embed = new EmbedBuilder().setColor(0x5865F2).setTitle('🎫 Support Ticket').setDescription('Got a question or issue? Click the button below to open a ticket!').addFields({ name: '📌 Rules', value: '• Be respectful while the ticket is open\n• Do not open unnecessary tickets\n• Close the ticket once your issue is resolved', inline: false });

      const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setLabel('🎫 Open Ticket').setStyle(ButtonStyle.Primary).setCustomId('ticket_open'));

      await channel.send({ embeds: [embed], components: [row] });
      await interaction.reply({ content: `✅ Ticket system set up in ${channel}!`, flags: 64 });
    }

    // === OPEN ===
    if (sub === 'open') {
      const existing = await Ticket.findOne({ guildId: guild.id, userId: user.id, status: 'open' });
      if (existing) return interaction.reply({ content: `❌ You already have an open ticket: <#${existing.channelId}>`, flags: 64 });

      const topic = interaction.options.getString('topic');
      const category = guild.channels.cache.find(c => c.type === ChannelType.GuildCategory && c.name.toLowerCase().includes('ticket')) ||
        await guild.channels.create({ name: '🎫 Tickets', type: ChannelType.GuildCategory });

      const ticketChannel = await guild.channels.create({
        name: `ticket-${user.username}`,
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

      const embed = new EmbedBuilder().setColor(0x57F287).setTitle('🎫 Your Ticket Has Been Opened!').setDescription(`**Topic:** ${topic}\n\nA staff member will assist you as soon as possible.\n\n🔒 To close the ticket: \`/ticket close\``).setFooter({ text: `Ticket ID: ${user.id}` });

      await ticketChannel.send({ content: `<@${user.id}>`, embeds: [embed], components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setLabel('🔒 Close Ticket').setStyle(ButtonStyle.Danger).setCustomId('ticket_close'))] });
      return interaction.reply({ content: `✅ Your ticket has been opened: ${ticketChannel}`, flags: 64 });
    }

    // === CLOSE ===
    if (sub === 'close') {
      const ticket = await Ticket.findOne({ guildId: guild.id, userId: user.id, channelId: channel.id, status: 'open' });
      if (!ticket && !isAdmin) return interaction.reply({ content: '❌ This is not a ticket channel or you do not have permission.', flags: 64 });

      if (ticket) {
        ticket.status = 'closed';
        await ticket.save();
      }
      await channel.send('🔒 Closing ticket...');
      setTimeout(() => channel.delete().catch(() => {}), 2000);
      return interaction.reply({ content: '🔒 Closing ticket...', flags: 64 });
    }

    // === STATS ===
    if (sub === 'stats') {
      const tickets = await Ticket.find({ guildId: guild.id });
      const open = tickets.filter(t => t.status === 'open').length;
      const closed = tickets.filter(t => t.status === 'closed').length;
      const embed = new EmbedBuilder().setColor(0x5865F2).setTitle('📊 Ticket Statistics').addFields(
        { name: '📋 Total', value: `${tickets.length}`, inline: true },
        { name: '🟢 Open', value: `${open}`, inline: true },
        { name: '🔴 Closed', value: `${closed}`, inline: true }
      );
      return interaction.reply({ embeds: [embed] });
    }
  }
};