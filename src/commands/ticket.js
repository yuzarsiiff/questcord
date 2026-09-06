const { SlashCommandBuilder, ChannelType, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { Ticket, GuildConfig } = require('../database/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ticket')
        .setDescription('Creates a new support ticket.')
        .addStringOption(option =>
            option.setName('topic')
                .setDescription('Describe your issue or request.')
                .setRequired(true)
        ),
    async execute(interaction) {
        await interaction.deferReply({ ephemeral: true });

        const guildId = interaction.guild.id;
        const user = interaction.user;
        const konu = interaction.options.getString('topic');
        const username = user.globalName || user.username || 'Bilinmiyor';

        try {
            // Sunucuda bu kullanıcının zaten açık bir ticket'ı var mı kontrol edelim
            const existing = await Ticket.findOne({ guildId, userId: user.id, status: 'open' });
            if (existing) {
                return interaction.editReply({ content: `❌ You already have an open ticket channel: <#${existing.channelId}>` });
            }

            // Discord içinde kullanıcıya özel gizli destek kanalı oluşturalım
            const channelName = `ticket-${user.username}`.toLowerCase().replace(/[^a-z0-9]/g, '');
            
            const ticketChannel = await interaction.guild.channels.create({
                name: channelName,
                type: ChannelType.GuildText,
                permissionOverwrites: [
                    {
                        id: interaction.guild.id, // @everyone görmesin
                        deny: [PermissionFlagsBits.ViewChannel],
                    },
                    {
                        id: user.id, // Talebi açan kullanıcı görsün
                        allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory],
                    },
                    {
                        id: interaction.client.user.id, // Bot görsün
                        allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory],
                    },
                ],
            });

            // MongoDB'ye kaydedelim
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

            // Kanalın içine ilk mesajı atalım
            const embed = new EmbedBuilder()
                .setColor('#10b981')
                .setTitle('🎫 Support Ticket Created')
                .setDescription(`Hello ${user}, our support team will assist you as soon as possible.\n\n**Topic:** ${konu}`)
                .setTimestamp();

            await ticketChannel.send({ content: `${user}`, embeds: [embed] });

            await interaction.editReply({ 
                content: `Your support ticket has been created successfully! Channel: ${ticketChannel}` 
            });

        } catch (err) {
            console.error('Ticket creation error:', err);
            await interaction.editReply({ content: 'An error occurred while creating the support ticket.' });
        }
    },
};