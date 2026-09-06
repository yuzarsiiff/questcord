const { SlashCommandBuilder, ChannelType, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { Ticket } = require('../database/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ticket')
        .setDescription('Support ticket system.')
        .addSubcommand(sub =>
            sub.setName('open')
                .setDescription('Creates a new support ticket.')
                .addStringOption(option =>
                    option.setName('topic')
                        .setDescription('Describe your issue or request.')
                        .setRequired(true)
                )
        )
        .addSubcommand(sub =>
            sub.Name('close') // Türkçe karakter hatası olmasın diye setName dikkat
                .setDescription('Closes the current support ticket channel.')
        ),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();
        const guildId = interaction.guild.id;
        const user = interaction.user;
        const channel = interaction.channel;
        const member = interaction.member;
        const isAdmin = member?.permissions?.has('Administrator');

        // === /ticket open ===
        if (sub === 'open') {
            await interaction.deferReply({ ephemeral: true });
            const konu = interaction.options.getString('topic');
            const username = user.globalName || user.username || 'Bilinmiyor';

            try {
                const existing = await Ticket.findOne({ guildId, userId: user.id, status: 'open' });
                if (existing) {
                    return interaction.editReply({ content: `❌ You already have an open ticket channel: <#${existing.channelId}>` });
                }

                const channelName = `ticket-${user.username}`.toLowerCase().replace(/[^a-z0-9]/g, '');
                
                const ticketChannel = await interaction.guild.channels.create({
                    name: channelName,
                    type: ChannelType.GuildText,
                    permissionOverwrites: [
                        {
                            id: interaction.guild.id,
                            deny: [PermissionFlagsBits.ViewChannel],
                        },
                        {
                            id: user.id,
                            allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory],
                        },
                        {
                            id: interaction.client.user.id,
                            allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory],
                        },
                    ],
                });

                await Ticket.create({
                    guildId,
                    userId: user.id,
                    username: username,
                    channelId: ticketChannel.id,
                    topic: konu,
                    status: 'open',
                    messages: [
                        {
                            senderId: user.id,
                            senderName: username,
                            message: konu,
                            isAdmin: false
                        }
                    ]
                });

                const embed = new EmbedBuilder()
                    .setColor('#10b981')
                    .setTitle('🎫 Support Ticket Created')
                    .setDescription(`Hello ${user}, our support team will assist you as soon as possible.\n\n**Topic:** ${konu}\n\n🔒 To close this ticket, type: \`/ticket close\``)
                    .setTimestamp();

                await ticketChannel.send({ content: `${user}`, embeds: [embed] });

                await interaction.editReply({ 
                    content: `Your support ticket has been created successfully! Channel: ${ticketChannel}` 
                });

            } catch (err) {
                console.error('Ticket creation error:', err);
                await interaction.editReply({ content: 'An error occurred while creating the support ticket.' });
            }
        }

        // === /ticket close ===
        if (sub === 'close') {
            await interaction.deferReply({ ephemeral: true });

            const ticket = await Ticket.findOne({ guildId, channelId: channel.id, status: 'open' });

            if (!ticket && !isAdmin) {
                return interaction.editReply({ content: '❌ This is not an active ticket channel or you do not have permission.' });
            }

            try {
                if (ticket) {
                    ticket.status = 'closed';
                    await ticket.save();
                }

                await interaction.editReply({ content: '🔒 Closing this ticket channel...' });
                
                setTimeout(async () => {
                    await channel.delete().catch(() => {});
                }, 2000);

            } catch (err) {
                console.error('Close ticket error:', err);
                await interaction.editReply({ content: 'An error occurred while closing the ticket.' });
            }
        }
    },
};