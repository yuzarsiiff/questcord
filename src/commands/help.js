const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Tüm bot komutlarını ve kullanım kılavuzunu gösterir.'),

    async execute(interaction) {
        const embed = new EmbedBuilder()
            .setColor(0x5865F2)
            .setTitle('📖 QuestCord — Komut Rehberi')
            .setDescription('Aşağıda sunucuda kullanabileceğiniz tüm komutlar listelenmiştir:')
            .addFields(
                {
                    name: '👤 Profil & Seviye',
                    value: '`/profile` — Profilinizi, seviyenizi ve sıralamanızı gösterir.\n`/daily` — Günlük QuestCoin ve XP bonusunuzu toplar.\n`/quest` — Günlük görevlerinizi gösterir ve ödül verir.'
                },
                {
                    name: '🛒 Mağaza & Ekonomi',
                    value: '`/shop` — Sunucu mağazasındaki ürünleri listeler.\n`/buy` — Mağazadan belirtilen eşyayı satın alır.\n`/givecoins` — Başka bir kullanıcıya para transferi yapar.'
                },
                {
                    name: '🎰 Şans Oyunları',
                    value: '`/coinflip` — Yazı-tura atarak paranızı katlayın.\n`/slots` — Slot makinesini çevirin.\n`/blackjack` — Bot ile 21 (Blackjack) oynayın.'
                },
                {
                    name: '⚙️ Yönetici Komutları',
                    value: '`/additem` — Mağazaya yeni eşya/rol ekler *(Yönetici yetkisi gerektirir)*.'
                }
            )
            .setFooter({ text: `${interaction.guild.name} • QuestCord Bot` })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    }
};