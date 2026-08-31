const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { User } = require('../database/db');
const { currency } = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('daily')
        .setDescription('Collect your daily reward and maintain your streak!'),

    async execute(interaction) {
        await interaction.deferReply();

        const { user, guildId } = interaction;
        const now = Date.now();
        const COOLDOWN = 24 * 60 * 60 * 1000;
        const STREAK_TIMEOUT = 48 * 60 * 60 * 1000;

        try {
            let userDoc = await User.findOne({ userId: user.id, guildId: guildId });

            if (!userDoc) {
                userDoc = await User.create({
                    userId: user.id,
                    guildId: guildId,
                    username: user.username,
                    avatar: user.displayAvatarURL({ dynamic: true })
                });
            }

            const timePassed = now - userDoc.lastDaily;

            if (timePassed < COOLDOWN && userDoc.lastDaily !== 0) {
                const remaining = COOLDOWN - timePassed;
                const hours = Math.floor(remaining / (1000 * 60 * 60));
                const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));

                return interaction.editReply({
                    content: `⏳ **Already Claimed!** You need to wait **${hours} hours ${minutes} minutes** before claiming again.`
                });
            }

            if (timePassed > STREAK_TIMEOUT && userDoc.lastDaily !== 0) {
                userDoc.dailyStreak = 1;
            } else {
                userDoc.dailyStreak += 1;
            }

            const baseCoins = 100;
            const streakBonus = (userDoc.dailyStreak - 1) * 25;
            const totalCoins = baseCoins + streakBonus;
            const totalXp = 50 + ((userDoc.dailyStreak - 1) * 10);

            userDoc.coins += totalCoins;
            userDoc.xp += totalXp;
            userDoc.lastDaily = now;
            await userDoc.save();

            const embed = new EmbedBuilder()
                .setColor(0xFEE75C)
                                .setTitle('🎁 Daily Reward Claimed!')
                .setDescription('You have successfully claimed your daily bonus!')
                .addFields(
                    { name: '🔥 Daily Streak', value: `\`${userDoc.dailyStreak} Days\``, inline: true },
                    { name: '💰 Coins Earned', value: `\`+${totalCoins} ${currency?.symbol || 'QC'}\` *(Bonus: +${streakBonus})*`, inline: true },
                    { name: '⭐ XP Earned', value: `\`+${totalXp} XP\``, inline: true },
                    { name: '💳 New Balance', value: `\`${userDoc.coins.toLocaleString()} ${currency?.symbol || 'QC'}\``, inline: false }
                )
                .setFooter({ text: 'Come back tomorrow to keep your streak!' })
                .setTimestamp();

            await interaction.editReply({ embeds: [embed] });
        } catch (error) {
            console.error('❌ [Daily Error]:', error);
            await interaction.editReply({ content: '❌ An error occurred while claiming your daily reward.' });
        }
    }
};