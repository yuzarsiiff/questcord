const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { User } = require('../database/db');
const { currency, dashboardUrl } = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('profile')
        .setDescription('Show user profile and statistics.')
        .addUserOption(opt => opt.setName('target').setDescription('User to view').setRequired(false)),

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
                    username: targetUser.username || 'Unknown',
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
                    { name: '🏆 Server Rank', value: `#${rank}`, inline: true },
                    { name: '⭐ Level', value: `${level}`, inline: true },
                    { name: `🪙 ${currency?.name || 'QuestCoin'}`, value: `${(userDoc.coins || 0).toLocaleString()} ${currency?.symbol || 'QC'}`, inline: true },
                    { name: '📊 XP Progress', value: `\`${progressBar}\` **${percentage}%**\n(${xp.toLocaleString()} / ${Math.floor(nextLevelXp).toLocaleString()} XP)`, inline: false },
                    { name: '🔥 Daily Streak', value: `${userDoc.dailyStreak || 0} Days`, inline: true },
                    { name: '🎙️ Voice Time', value: `${userDoc.voiceTime || 0} min`, inline: true },
                    { name: '💬 Message Count', value: `${userDoc.messageCount || 0}`, inline: true },
                    { name: '🌐 Web Panel', value: `[View Dashboard](${dashboardUrl})`, inline: false }
                )
                .setFooter({ text: `Requested by: ${interaction.user.username}` })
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
            console.error('❌ [Profile Error]:', error);
            await interaction.editReply({ content: '❌ An error occurred while loading profile info.' }).catch(() => {});
        }
    }
};