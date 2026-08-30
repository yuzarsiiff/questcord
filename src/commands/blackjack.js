const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } = require('discord.js');
const { User, Quest } = require('../database/db');
const { currency } = require('../config');

const SUITS = ['♠️', '♥️', '♦️', '♣️'];
const VALUES = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

function drawCard() {
    const suit = SUITS[Math.floor(Math.random() * SUITS.length)];
    const val = VALUES[Math.floor(Math.random() * VALUES.length)];
    return { suit, val };
}

function calculateHand(hand) {
    let score = 0;
    let aces = 0;

    for (const card of hand) {
        if (['J', 'Q', 'K'].includes(card.val)) {
            score += 10;
        } else if (card.val === 'A') {
            aces += 1;
            score += 11;
        } else {
            score += parseInt(card.val, 10);
        }
    }

    while (score > 21 && aces > 0) {
        score -= 10;
        aces -= 1;
    }
    return score;
}

// OwO tarzı kart kutucukları formatı
function formatHand(hand, hideDealer = false) {
    if (hideDealer) {
        return `\`${hand[0].val}${hand[0].suit}\` \`🂠?\``;
    }
    return hand.map(c => `\`${c.val}${c.suit}\``).join(' ');
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('blackjack')
        .setDescription('OwO tarzı Blackjack (21) masası açar.')
        .addIntegerOption(opt => 
            opt.setName('miktar')
               .setDescription('Bahis miktarı')
               .setRequired(true)
               .setMinValue(10)
        ),

    async execute(interaction) {
        await interaction.deferReply().catch(() => {});

        const { user, guildId } = interaction;
        const firstOption = interaction.options.data[0];
        const rawBet = interaction.options.getInteger('miktar') 
                    || interaction.options.getInteger('bet') 
                    || (firstOption ? Number(firstOption.value) : 0);

        const bet = parseInt(rawBet, 10) || 0;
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

            // Görev ilerlemesi
            await Quest.findOneAndUpdate(
                { userId: user.id, guildId, questType: 'games', assignedDate: today, completed: false },
                { $inc: { currentCount: 1 } }
            ).catch(() => {});

            // Kartlar
            const playerHand = [drawCard(), drawCard()];
            const dealerHand = [drawCard(), drawCard()];

            let playerScore = calculateHand(playerHand);
            let dealerScore = calculateHand(dealerHand);

            // Doğrudan Blackjack (21)
            if (playerScore === 21) {
                const winAmount = Math.floor(bet * 1.5);
                userDoc.coins = currentCoins + winAmount;
                await userDoc.save();

                const bjEmbed = new EmbedBuilder()
                    .setColor(0x57F287)
                    .setAuthor({ name: `${user.username}, you bet ${bet.toLocaleString()} to play blackjack`, iconURL: user.displayAvatarURL({ size: 128 }) })
                    .setDescription(
                        `**Dealer [${dealerScore}]**\u3000\u3000\u3000\u3000**${user.username} [${playerScore}]***\n` +
                        `${formatHand(dealerHand, false)}\u3000\u3000\u3000\u3000\u3000${formatHand(playerHand)}\n\n` +
                        `🎲 ~ You won **${winAmount.toLocaleString()} ${sym}**! (BLACKJACK)`
                    );

                return interaction.editReply({ embeds: [bjEmbed] });
            }

            // OwO Oyun İçi Embed
            const buildEmbed = (hideDealer = true) => {
                const dScoreStr = hideDealer ? '?' : dealerScore.toString();
                return new EmbedBuilder()
                    .setColor(0x5865F2)
                    .setAuthor({ name: `${user.username}, you bet ${bet.toLocaleString()} to play blackjack`, iconURL: user.displayAvatarURL({ size: 128 }) })
                    .setDescription(
                        `**Dealer [${dScoreStr}]**\u3000\u3000\u3000\u3000**${user.username} [${playerScore}]***\n` +
                        `${formatHand(dealerHand, hideDealer)}\u3000\u3000\u3000\u3000\u3000${formatHand(playerHand)}`
                    );
            };

            // OwO Tarzı Yumruk ve Dur Butonları
            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('bj_hit').setEmoji('👊').setStyle(ButtonStyle.Secondary),
                new ButtonBuilder().setCustomId('bj_stand').setEmoji('🛑').setStyle(ButtonStyle.Secondary)
            );

            const response = await interaction.editReply({ embeds: [buildEmbed(true)], components: [row] });

            const collector = response.createMessageComponentCollector({
                componentType: ComponentType.Button,
                time: 45000,
                filter: i => i.user.id === user.id
            });

            collector.on('collect', async i => {
                if (i.customId === 'bj_hit') {
                    playerHand.push(drawCard());
                    playerScore = calculateHand(playerHand);

                    if (playerScore > 21) {
                        collector.stop('bust');
                    } else if (playerScore === 21) {
                        collector.stop('stand');
                    } else {
                        await i.update({ embeds: [buildEmbed(true)], components: [row] }).catch(() => {});
                    }
                } else if (i.customId === 'bj_stand') {
                    collector.stop('stand');
                }
            });

            collector.on('end', async (_, reason) => {
                if (reason === 'stand') {
                    while (dealerScore < 17) {
                        dealerHand.push(drawCard());
                        dealerScore = calculateHand(dealerHand);
                    }
                }

                let resultMsg = '';
                let netChange = 0;
                let color = 0x5865F2;

                if (reason === 'bust' || playerScore > 21) {
                    resultMsg = `💀 ~ You busted and lost **${bet.toLocaleString()} ${sym}**!`;
                    netChange = -bet;
                    color = 0xED4245;
                } else if (dealerScore > 21) {
                    resultMsg = `🎲 ~ Dealer busted! You won **${bet.toLocaleString()} ${sym}**!`;
                    netChange = bet;
                    color = 0x57F287;
                } else if (playerScore > dealerScore) {
                    resultMsg = `🎲 ~ You won **${bet.toLocaleString()} ${sym}**!`;
                    netChange = bet;
                    color = 0x57F287;
                } else if (playerScore < dealerScore) {
                    resultMsg = `💀 ~ You lost **${bet.toLocaleString()} ${sym}**!`;
                    netChange = -bet;
                    color = 0xED4245;
                } else {
                    resultMsg = `🤝 ~ Tied! You got your **${bet.toLocaleString()} ${sym}** back.`;
                    netChange = 0;
                    color = 0xFEE75C;
                }

                userDoc.coins = Math.max(0, (Number(userDoc.coins) || 0) + netChange);
                await userDoc.save();

                const finalEmbed = new EmbedBuilder()
                    .setColor(color)
                    .setAuthor({ name: `${user.username}, you bet ${bet.toLocaleString()} to play blackjack`, iconURL: user.displayAvatarURL({ size: 128 }) })
                    .setDescription(
                        `**Dealer [${dealerScore}]**\u3000\u3000\u3000\u3000**${user.username} [${playerScore}]***\n` +
                        `${formatHand(dealerHand, false)}\u3000\u3000\u3000\u3000\u3000${formatHand(playerHand)}\n\n` +
                        `${resultMsg}`
                    );

                await interaction.editReply({ embeds: [finalEmbed], components: [] }).catch(() => {});
            });

        } catch (error) {
            console.error('❌ [Blackjack Hatası]:', error);
            await interaction.editReply({ content: '❌ Oyun sırasında bir hata oluştu.' }).catch(() => {});
        }
    }
};