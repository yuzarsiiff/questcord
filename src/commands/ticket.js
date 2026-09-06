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
                        .setDescription('Main topic or title of your ticket.')
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option.setName('description')
                        .setDescription('Detailed explanation of your issue.')
                        .setRequired(false)
                )
        )
        .addSubcommand(sub =>
            sub.setName('close')
                .setDescription('Closes the current support ticket channel.')
        ),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();
        const guild = interaction.guild;
        const guildId = guild.id;
        const user = interaction.user;
        const channel = interaction.channel;
        const member = interaction.member;
        const isAdmin = member?.permissions?.has('Administrator');

        // === /ticket open ===
        if (sub === 'open') {
            await interaction.deferReply({ ephemeral: true });
            const topic = interaction.options.getString('topic');
            const detail = interaction.options.getString('description') || 'No additional details provided.';
            const username = user.globalName || user.username || 'Unknown';

            try {
                const existing = await Ticket.findOne({ guildId, userId: user.id, status: 'open' });
                if (existing) {
                    return interaction.editReply({ content: `❌ You already have an open support ticket channel: <#${existing.channelId}>` });
                }

                // 1. Find or automatically create the "🎫 Tickets" category with emoji
                let category = guild.channels.cache.find(c => c.name.toLowerCase() === '🎫 tickets' && c.type === ChannelType.GuildCategory);
                if (!category) {
                    category = guild.channels.cache.find(c => c.name.toLowerCase() === 'tickets' && c.type === ChannelType.GuildCategory);
                }
                
                if (!category) {
                    category = await guild.channels.create({
                        name: '🎫 Tickets',
                        type: ChannelType.GuildCategory,
                        permissionOverwrites: [
                            {
                                id: guild.id,
                                deny: [PermissionFlagsBits.ViewChannel],
                            },
                        ],
                    });
                }

                const channelName = `ticket-${user.username}`.toLowerCase().replace(/[^a-z0-9]/g, '');
                
                // 2. Create the channel under the "🎫 Tickets" category
                const ticketChannel = await guild.channels.create({
                    name: channelName,
                    type: ChannelType.GuildText,
                    parent: category.id,
                    permissionOverwrites: [
                        {
                            id: guild.id,
                            deny: [PermissionFlagsBits.ViewChannel],
                        },
                        {
                            id: user.id,
                            allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory],
                        },
                        {
                            id: interaction.client.user.id,
                            // BURASI DÜZELTİLDİ: Hatalı olan PermissionDestBits kaldırıldı
                            allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageChannels],
                        },
                    ],
                });

                await Ticket.create({
                    guildId,
                    userId: user.id,
                    username: username,
                    channelId: ticketChannel.id,
                    topic: topic,
                    status: 'open',
                    messages: [
                        {
                            senderId: user.id,
                            senderName: username,
                            message: `**Topic:** ${topic}\n**Details:** ${detail}`,
                            isAdmin: false
                        }
                    ]
                });

                const embed = new EmbedBuilder()
                    .setColor('#10b981')
                    .setTitle('🎫 Support Ticket Created')
                    .setDescription(`Hello ${user}, our support team will assist you as soon as possible.\n\n**Topic:** ${topic}\n**Details:** ${detail}\n\n🔒 To close this ticket, type: \`/ticket close\``)
                    .setTimestamp();

                await ticketChannel.send({ content: `${user}`, embeds: [embed] });

                await interaction.editReply({ 
                    content: `Your support ticket has been created successfully! Channel: ${ticketChannel}` 
                });

            } catch (err) {
                console.error('Ticket creation error:', err);
                await interaction.editReply({ content: `❌ An error occurred while creating the ticket: ${err.message}` });
            }
        }

        // === /ticket close ===
        if (sub === 'close') {
            await interaction.deferReply({ ephemeral: true });

            const ticket = await Ticket.findOne({ guildId, channelId: channel.id, status: 'open' });

            if (!ticket && !isAdmin) {
                return interaction.editReply({ content: '❌ This is not an active support ticket channel or you do not have permission.' });
            }

            try {
                if (ticket) {
                    ticket.status = 'closed';
                    await ticket.save();
                }

                await interaction.editReply({ content: '🔒 Closing this support ticket channel...' });
                
                setTimeout(async () => {
                    await channel.delete().catch(() => {});
                }, 2000);

            } catch (err) {
                console.error('Close ticket error:', err);
                await interaction.editReply({ content: `❌ An error occurred while closing: ${err.message}` });
            }
        }
    },
};