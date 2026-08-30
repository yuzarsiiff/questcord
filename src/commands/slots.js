const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { User, Quest } = require('../database/db');
const { currency } = require('../config');

const ICONS = ['🍒', '🍋', '🍇', '💎', '7️⃣'];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('slots')
        .setDescription('Slot makinesini çevirin ve şansınızı deneyin!')
        .addIntegerOption(opt => opt.setName('bet').setDescription('Bahis miktarı').setRequired(true).setMinValue(10)),

    async execute(interaction) {
        await interaction.deferReply().catch(() => {});

        const { user, guildId } = interaction;
        const firstOption = interaction.options.data[0];
        const rawBet = interaction.options.getInteger('bet') 
                    || interaction.options.getInteger('miktar') 
                    || (firstOption ? Number(firstOption.value) : 0);

        const bet = parseInt(rawBet, 10) || 0;
        const sym = currency?.symbol || 'QC';
        const today = new Date().toISOString().split('T')[0];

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

            // Görev ilerlemesi
            await Quest.findOneAndUpdate(
                { userId: user.id, guildId, questType: 'games', assignedDate: today, completed: false },
                { $inc: { currentCount: 1 } }
            ).catch(() => {});

            const slot1 = ICONS[Math.floor(Math.random() * ICONS.length)];
            const slot2 = ICONS[Math.floor(Math.random() * ICONS.length)];
            const slot3 = ICONS[Math.floor(Math.random() * ICONS.length)];

            let multiplier = 0;
            if (slot1 === slot2 && slot2 === slot3) {
                multiplier = slot1 === '7️⃣' ? 10 : (slot1 === '💎' ? 5 : 3);
            } else if (slot1 === slot2 || slot2 === slot3 || slot1 === slot3) {
                multiplier = 1.5;
            }

            const won = multiplier > 0;
            // Net kazanç ve bakiye hesabı
            const netGain = won ? Math.floor(bet * multiplier) - bet : -bet;
            const updatedCoins = Math.max(0, currentCoins + netGain);

            userDoc.coins = updatedCoins;
            await userDoc.save();

            const embed = new EmbedBuilder()
                .setColor(won ? 0x57F287 : 0xED4245)
                .setTitle('🎰 Slot Makinesi')
                .setDescription(`╔══════════╗\n║  ${slot1} ┃ ${slot2} ┃ ${slot3}  ║\n╚══════════╝\n\n` + 
                    (won ? `🎉 **Tebrikler! ${multiplier}x Kazandınız!**` : '💥 **Kaybettiniz! Tekrar deneyin.**'))
                .addFields(
                    { name: won ? '💰 Net Kazanç' : '💸 Kaybedilen', value: `\`${won ? '+' : ''}${netGain.toLocaleString()} ${sym}\``, inline: true },
                    { name: '💳 Güncel Bakiye', value: `\`${updatedCoins.toLocaleString()} ${sym}\``, inline: true }
                )
                .setTimestamp();

            await interaction.editReply({ embeds: [embed] });
        } catch (error) {
            console.error('❌ [Slots Hatası]:', error);
            await interaction.editReply({ content: '❌ Slot oyunu sırasında bir hata oluştu.' }).catch(() => {});
        }
    }
};