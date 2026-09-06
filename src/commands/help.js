const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Shows all bot commands and usage guide.'),

    async execute(interaction) {
        const embed = new EmbedBuilder()
            .setColor(0x10b981)
            .setTitle('📖 QuestCord — Command Guide')
            .setDescription('Here is the list of all available commands you can use in this server:')
            .addFields(
                {
                    name: '👤 Profile & Quests',
                    value: '`/profile` — Shows your profile, level, and ranking.\n`/daily` — Collect your daily QuestCoin and XP bonus.\n`/quests` — Views your daily quests and claims rewards.'
                },
                {
                    name: '🛒 Shop & Economy',
                    value: '`/shop` — Lists items available in the server shop.\n`/_buy_` — Buys a specified item from the shop.\n`/inventory` — Shows the items you own in your inventory.'
                },
                {
                    name: '🎫 Support & Giveaway',
                    value: '`/ticket` — Creates a new support ticket.\n`/giveaway` — Views or joins active giveaways in the server.'
                },
                {
                    name: '🎰 Fun & Games',
                    value: '`/coinflip` — Flip a coin to double your balance.\n`/slots` — Spin the slot machine.\n`/blackjack` — Play 21 (Blackjack) against the bot.'
                }
            )
            .setFooter({ text: `${interaction.guild.name} • QuestCord Bot` })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    }
};