const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Show all bot commands and usage guide.'),

    async execute(interaction) {
        const embed = new EmbedBuilder()
            .setColor(0x5865F2)
            .setTitle('📖 QuestCord — Command Guide')
            .setDescription('Below is a list of all commands you can use in this server:')
            .addFields(
                {
                    name: '👤 Profile & Level',
                    value: '`/profile` — Shows your profile, level, and rank.\n`/daily` — Collect your daily QuestCoin and XP bonus.\n`/quest` — Shows your daily quests and gives rewards.'
                },
                {
                    name: '🛒 Shop & Economy',
                    value: '`/shop` — Lists items in the server shop.\n`/buy` — Buys the specified item from the shop.\n`/givecoins` — Transfers coins to another user.'
                },
                {
                    name: '🎰 Chance Games',
                    value: '`/coinflip` — Flip a coin to double your money.\n`/slots` — Spin the slot machine.\n`/blackjack` — Play 21 (Blackjack) against the bot.'
                },
                {
                    name: '⚙️ Admin Commands',
                    value: '`/additem` — Adds a new item/role to the shop *(Requires Admin permission)*.'
                }
            )
            .setFooter({ text: `${interaction.guild.name} • QuestCord Bot` })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    }
};