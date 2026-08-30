const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { Item } = require('../database/db');
const { currency } = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('shop')
        .setDescription('Sunucu mağazasını görüntüler.'),

    async execute(interaction) {
        await interaction.deferReply();
        const guildId = interaction.guildId;

        try {
            const items = await Item.find({ guildId });

            if (items.length === 0) {
                return interaction.editReply({ content: '🛒 Sunucu mağazasında henüz satılık bir eşya bulunmuyor. Yöneticiler `/additem` ile ekleyebilir!' });
            }

            const embed = new EmbedBuilder()
                .setColor(0x5865F2)
                .setTitle(`🛍️ ${interaction.guild.name} - Sunucu Mağazası`)
                .setDescription(`Bir eşyayı almak için **/buy [eşya_id]** komutunu kullanabilirsiniz.\n──────────────────────────────`)
                .setTimestamp();

            items.forEach((item, index) => {
                embed.addFields({
                    name: `${index + 1}. ${item.name} — ${item.price} ${currency?.symbol || 'QC'}`,
                    value: `📝 ${item.description}${item.roleId ? `\n🎭 **Rol:** <@&${item.roleId}>` : ''}`,
                    inline: false
                });
            });

            await interaction.editReply({ embeds: [embed] });
        } catch (error) {
            console.error('❌ [Shop Hatası]:', error);
            await interaction.editReply({ content: '❌ Mağaza yüklenirken bir hata oluştu.' });
        }
    }
};