const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { Inventory, Item } = require('../database/db');
const { currency } = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('inventory')
        .setDescription('Sahip olduğunuz eşyaları ve envanterinizi görüntüler.')
        .addUserOption(opt => opt.setName('target').setDescription('Envanteri görüntülenecek kullanıcı').setRequired(false)),

    async execute(interaction) {
        await interaction.deferReply().catch(() => {});

        const targetUser = interaction.options.getUser('target') || interaction.user;
        const guildId = interaction.guildId;
        const userAvatar = targetUser.displayAvatarURL({ size: 256 }) || 'https://cdn.discordapp.com/embed/avatars/0.png';

        try {
            // Kullanıcının envanterindeki eşyaları Item detaylarıyla birlikte çek
            const userInventory = await Inventory.find({ userId: targetUser.id, guildId }).populate('itemId');

            // Geçerli eşyaları filtrele (silinmiş eşyalar varsa ayıkla)
            const validItems = userInventory.filter(inv => inv.itemId !== null && inv.quantity > 0);

            if (validItems.length === 0) {
                const emptyEmbed = new EmbedBuilder()
                    .setColor(0x5865F2)
                    .setAuthor({ name: `${targetUser.username} - Envanter`, iconURL: userAvatar })
                    .setDescription('🎒 Bu envanter şu anda tamamen boş!\nMağazadan eşya almak için **/shop** ve **/buy** komutlarını kullanabilirsiniz.')
                    .setTimestamp();

                return interaction.editReply({ embeds: [emptyEmbed] });
            }

            const embed = new EmbedBuilder()
                .setColor(0x57F287)
                .setAuthor({ name: `${targetUser.username} - Çantası ve Eşyaları`, iconURL: userAvatar })
                .setDescription(`Toplam **${validItems.length}** farklı eşyaya sahipsiniz.\n──────────────────────────────`)
                .setTimestamp();

            validItems.forEach((inv, index) => {
                const item = inv.itemId;
                embed.addFields({
                    name: `${index + 1}. 📦 ${item.name} (x${inv.quantity})`,
                    value: `📝 ${item.description}\n💰 Değer: **${item.price.toLocaleString()} ${currency?.symbol || 'QC'}**${item.roleId ? ` | 🎭 **Rol:** <@&${item.roleId}>` : ''}`,
                    inline: false
                });
            });

            await interaction.editReply({ embeds: [embed] });
        } catch (error) {
            console.error('❌ [Inventory Hatası]:', error);
            await interaction.editReply({ content: '❌ Envanter bilgileri yüklenirken bir hata oluştu.' });
        }
    }
};