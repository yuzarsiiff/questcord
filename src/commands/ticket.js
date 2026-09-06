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
            sub.setName('close')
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
                    return interaction.editReply({ content: `❌ Zaten açık bir destek talebiniz bulunuyor: <#${existing.channelId}>` });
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
                            allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageChannels],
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
                    .setTitle('🎫 Destek Talebi Oluşturuldu')
                    .setDescription(`Merhaba ${user}, destek ekibimiz en kısa sürede sizinle ilgilenecektir.\n\n**Konu:** ${konu}\n\n🔒 Bu talebi kapatmak için: \`/ticket close\``)
                    .setTimestamp();

                await ticketChannel.send({ content: `${user}`, embeds: [embed] });

                await interaction.editReply({ 
                    content: `Destek talebi başarıyla oluşturuldu! Kanal: ${ticketChannel}` 
                });

            } catch (err) {
                console.error('Ticket creation error:', err);
                await interaction.editReply({ content: `❌ Ticket oluşturulurken hata oluştu: ${err.message}` });
            }
        }

        // === /ticket close ===
        if (sub === 'close') {
            await interaction.deferReply({ ephemeral: true });

            const ticket = await Ticket.findOne({ guildId, channelId: channel.id, status: 'open' });

            if (!ticket && !isAdmin) {
                return interaction.editReply({ content: '❌ Bu kanal aktif bir destek talebi değil veya bu işlem için yetkiniz yok.' });
            }

            try {
                if (ticket) {
                    ticket.status = 'closed';
                    await ticket.save();
                }

                await interaction.editReply({ content: '🔒 Destek talebi kapatılıyor ve kanal siliniyor...' });
                
                setTimeout(async () => {
                    await channel.delete().catch(() => {});
                }, 2000);

            } catch (err) {
                console.error('Close ticket error:', err);
                await interaction.editReply({ content: `❌ Kapatılırken hata oluştu: ${err.message}` });
            }
        }
    },
};