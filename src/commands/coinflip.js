const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { User, Quest } = require('../database/db');
const { currency } = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('coinflip')
        .setDescription('OwO tarzı Yazı Tura (Coinflip) oynayın!')
        .addIntegerOption(opt => 
            opt.setName('miktar')
               .setDescription('Bahis miktarı')
               .setRequired(true)
               .setMinValue(10)
        )
        .addStringOption(opt => 
            opt.setName('secim')
               .setDescription('Yazı mı (H) Tura mı (T)?')
               .setRequired(false)
               .addChoices(
                   { name: 'Yazı (Heads)', value: 'heads' },
                   { name: 'Tura (Tails)', value: 'tails' }
               )
        ),

    async execute(interaction) {
        await interaction.deferReply().catch(() => {});

        const { user, guildId } = interaction;
        const firstOption = interaction.options.data[0];
        
        // Bahis miktarını güvenli oku
        const rawBet = interaction.options.getInteger('miktar') 
                    || interaction.options.getInteger('bet') 
                    || (firstOption ? Number(firstOption.value) : 0);

        const bet = parseInt(rawBet, 10) || 0;
        
        // Seçim (opsiyonel: varsayılan heads/yazı)
        let choice = interaction.options.getString('secim') || 'heads';
        choice = choice.toLowerCase();
        
        const sym = currency?.symbol || 'QC';
        const today = new Date().toISOString().split('T')[0];

        if (bet < 10) {
            return interaction.editReply({ 
                content: `❌ Minimum bahis miktarı 10 ${sym} olmalıdır.` 
            }).catch(() => {});
        }

        try {
            let userDoc = await User.findOne({ userId: user.id, guildId });

            if (!userDoc) {
                userDoc = await User.create({
                    userId: user.id,
                    guildId,
                    username: user.username || 'Bilinmiyor',
                    coins: 0
                });
            }

            const currentCoins = Number(userDoc.coins) || 0;

            if (currentCoins < bet) {
                return interaction.editReply({ 
                    content: `❌ Yetersiz bakiye! Mevcut bakiyeniz: **${currentCoins.toLocaleString()} ${sym}**` 
                }).catch(() => {});
            }

            // Görev ilerlet (varsa)
            await Quest.findOneAndUpdate(
                { userId: user.id, guildId, questType: 'games', assignedDate: today, completed: false },
                { $inc: { currentCount: 1 } }
            ).catch(() => {});

            // Yazı tura atışı
            const outcomes = ['heads', 'tails'];
            const flipResult = outcomes[Math.floor(Math.random() * outcomes.length)];
            const won = flipResult === choice;

            // Bakiye güncelleme
            const netChange = won ? bet : -bet;
            userDoc.coins = Math.max(0, currentCoins + netChange);
            await userDoc.save();

            const resultName = flipResult === 'heads' ? 'heads' : 'tails';
            const userChoiceName = choice === 'heads' ? 'heads' : 'tails';
            const coinIcon = flipResult === 'heads' ? '🪙' : '🪙';

            let resultText = '';
            let embedColor = 0x5865F2;

            if (won) {
                resultText = `🎲 ~ and you won **${bet.toLocaleString()} ${sym}**!`;
                embedColor = 0x57F287; // Yeşil
            } else {
                resultText = `💀 ~ and you lost it all... :c`;
                embedColor = 0xED4245; // Kırmızı
            }

            // OwO formatında minimalist kart
            const embed = new EmbedBuilder()
                .setColor(embedColor)
                .setAuthor({ 
                    name: `${user.username}, you spent ${bet.toLocaleString()} and chose ${userChoiceName}`, 
                    iconURL: user.displayAvatarURL({ size: 128 }) 
                })
                .setDescription(
                    `The coin spins and lands on **${resultName}**! ${coinIcon}\n\n` +
                    `${resultText}`
                );

            await interaction.editReply({ embeds: [embed] });

        } catch (error) {
            console.error('❌ [Coinflip Hatası]:', error);
            await interaction.editReply({ content: '❌ Oyun sırasında bir hata oluştu.' }).catch(() => {});
        }
    }
};