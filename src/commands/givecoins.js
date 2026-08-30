const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { User } = require('../database/db');
const { currency } = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('givecoins')
        .setDescription('Bir kullanıcıya veya kendinize para ekler (Yalnızca Yönetici/Sunucu Sahibi).')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addIntegerOption(opt => opt.setName('miktar').setDescription('Eklenecek bakiye miktarı').setRequired(true))
        .addUserOption(opt => opt.setName('hedef').setDescription('Para verilecek kullanıcı (Boş bırakırsanız kendinize verir)').setRequired(false)),

    async execute(interaction) {
        await interaction.deferReply().catch(() => {});

        const isOwner = interaction.guild?.ownerId === interaction.user.id;
        const isAdmin = interaction.member?.permissions?.has(PermissionFlagsBits.Administrator);

        if (!isOwner && !isAdmin) {
            return interaction.editReply({ content: '⛔ Bu komutu yalnızca sunucu sahibi ve yöneticiler kullanabilir!' }).catch(() => {});
        }

        const rawAmount = interaction.options.getInteger('miktar');
        const amount = Number(rawAmount) || 0;
        const targetUser = interaction.options.getUser('hedef') || interaction.user;
        const guildId = interaction.guildId;

        if (!targetUser) {
            return interaction.editReply({ content: '❌ Geçerli bir kullanıcı bulunamadı.' }).catch(() => {});
        }

        try {
            let userDoc = await User.findOne({ userId: targetUser.id, guildId });
            if (!userDoc) {
                userDoc = await User.create({
                    userId: targetUser.id,
                    guildId,
                    username: targetUser.username || 'Bilinmiyor',
                    coins: 0,
                    xp: 0
                });
            }

            userDoc.coins = (Number(userDoc.coins) || 0) + amount;
            await userDoc.save();

            const currentCoins = Number(userDoc.coins) || 0;

            const embed = new EmbedBuilder()
                .setColor(0x57F287)
                .setTitle('💸 Bakiye Tanımlandı!')
                .setDescription(`**${targetUser.username}** kullanıcısına **${amount.toLocaleString()} ${currency?.symbol || 'QC'}** eklendi.\n💰 Güncel Bakiye: **${currentCoins.toLocaleString()} ${currency?.symbol || 'QC'}**`)
                .setTimestamp();

            await interaction.editReply({ embeds: [embed] }).catch(() => {});
        } catch (error) {
            console.error('❌ [Givecoins Hatası]:', error);
            await interaction.editReply({ content: '❌ Para eklenirken bir hata oluştu.' }).catch(() => {});
        }
    }
};