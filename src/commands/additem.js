const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { Item } = require('../database/db');
const { currency } = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('additem')
        .setDescription('Mağazaya yeni bir ürün ekler.')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addStringOption(opt => opt.setName('name').setDescription('Eşyanın adı').setRequired(true))
        .addIntegerOption(opt => opt.setName('price').setDescription('Fiyatı').setRequired(true).setMinValue(1))
        .addStringOption(opt => opt.setName('description').setDescription('Açıklaması').setRequired(false))
        .addRoleOption(opt => opt.setName('role').setDescription('Satın alındığında verilecek Discord rolü (Opsiyonel)').setRequired(false)),

    async execute(interaction) {
        await interaction.deferReply();

        const name = interaction.options.getString('name');
        const price = interaction.options.getInteger('price');
        const description = interaction.options.getString('description') || 'Özel eşya';
        const role = interaction.options.getRole('role');
        const guildId = interaction.guildId;

        try {
            const newItem = await Item.create({
                guildId,
                name,
                price,
                description,
                roleId: role ? role.id : null
            });

            const embed = new EmbedBuilder()
                .setColor(0x57F287)
                .setTitle('✅ Ürün Mağazaya Eklendi')
                .addFields(
                    { name: '📦 Eşya Adı', value: `${newItem.name}`, inline: true },
                    { name: '💰 Fiyat', value: `${newItem.price.toLocaleString()} ${currency?.symbol || 'QC'}`, inline: true },
                    { name: '🎭 Verilecek Rol', value: role ? `${role.name}` : 'Yok', inline: true },
                    { name: '📝 Açıklama', value: `${newItem.description}`, inline: false }
                )
                .setTimestamp();

            await interaction.editReply({ embeds: [embed] });
        } catch (error) {
            console.error('❌ [AddItem Hatası]:', error);
            await interaction.editReply({ content: '❌ Eşya eklenirken bir hata oluştu.' });
        }
    }
};