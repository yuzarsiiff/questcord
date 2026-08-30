const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { User } = require('../database/db');
const { currency, dashboardUrl } = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('profile')
        .setDescription('Kullanıcı profilini ve istatistiklerini gösterir.')
        .addUserOption(opt => opt.setName('target').setDescription('Görüntülenecek kullanıcı').setRequired(false)),

    async execute(interaction) {
        await interaction.deferReply().catch(() => {});

        const targetUser = interaction.options.getUser('target') || interaction.user;
        const guildId = interaction.guildId;
        const userAvatar = targetUser.displayAvatarURL({ size: 256 }) || 'https://cdn.discordapp.com/embed/avatars/0.png';

        try {
            let userDoc = await User.findOne({ userId: targetUser.id, guildId });

            if (!userDoc) {
                userDoc = await User.create({
                    userId: targetUser.id,
                    guildId,
                    username: targetUser.username || 'Bilinmiyor',
                    avatar: userAvatar,
                    xp: 0,
                    coins: 0,
                    voiceTime: 0,
                    messageCount: 0,
                    dailyStreak: 0
                });
            } else {
                userDoc.username = targetUser.username || userDoc.username;
                userDoc.avatar = userAvatar;
                await userDoc.save();
            }

            const rank = (await User.countDocuments({ guildId, xp: { $gt: userDoc.xp || 0 } })) + 1;
            const xp = userDoc.xp || 0;
            const level = Math.floor(0.1 * Math.sqrt(xp));
            const nextLevelXp = Math.pow((level + 1) / 0.1, 2);
            const currentLevelBaseXp = Math.pow(level / 0.1, 2);
            const progressXp = Math.max(0, xp - currentLevelBaseXp);
            const neededXp = Math.max(1, nextLevelXp - currentLevelBaseXp);
            const percentage = Math.min(100, Math.max(0, Math.floor((progressXp / neededXp) * 100)));

            const filledBlocks = Math.min(10, Math.max(0, Math.floor(percentage / 10)));
            const emptyBlocks = 10 - filledBlocks;
            const progressBar = `[${'■'.repeat(filledBlocks)}${'□'.repeat(emptyBlocks)}]`;

            const embed = new EmbedBuilder()
                .setColor(0x5865F2)
                .setAuthor({ name: `${targetUser.username}'s Profile`, iconURL: userAvatar })
                .setThumbnail(userAvatar)
                .addFields(
                    { name: '🏆 Sunucu Sıralaması', value: `#${rank}`, inline: true },
                    { name: '⭐ Seviye', value: `${level}`, inline: true },
                    { name: `🪙 ${currency?.name || 'QuestCoin'}`, value: `${(userDoc.coins || 0).toLocaleString()} ${currency?.symbol || 'QC'}`, inline: true },
                    { name: '📊 XP İlerlemesi', value: `\`${progressBar}\` **${percentage}%**\n(${xp.toLocaleString()} / ${Math.floor(nextLevelXp).toLocaleString()} XP)`, inline: false },
                    { name: '🔥 Günlük Seri', value: `${userDoc.dailyStreak || 0} Gün`, inline: true },
                    { name: '🎙️ Ses Süresi', value: `${userDoc.voiceTime || 0} dk`, inline: true },
                    { name: '💬 Mesaj Sayısı', value: `${userDoc.messageCount || 0}`, inline: true },
                    { name: '🌐 Web Paneli', value: `[Dashboard'u Görüntüle](${dashboardUrl})`, inline: false }
                )
                .setFooter({ text: `İsteyen: ${interaction.user.username}` })
                .setTimestamp();

            // Doğrudan tıklanabilen web butonu
            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setLabel('🌐 Web Dashboard')
                    .setStyle(ButtonStyle.Link)
                    .setURL(dashboardUrl)
            );

            await interaction.editReply({ embeds: [embed], components: [row] });
        } catch (error) {
            console.error('❌ [Profile Hatası]:', error);
            await interaction.editReply({ content: '❌ Profil bilgileri yüklenirken bir hata oluştu.' }).catch(() => {});
        }
    }
};