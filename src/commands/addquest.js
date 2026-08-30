const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { RoleQuestTemplate } = require('../database/db');
const { currency } = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('addquest')
        .setDescription('Belirli bir role veya herkese özel günlük görev şablonu ekler.')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addStringOption(opt => 
            opt.setName('tip')
               .setDescription('Görev türü')
               .setRequired(true)
               .addChoices(
                   { name: '💬 Mesaj Görevi', value: 'messages' },
                   { name: '🎲 Mini Oyun Görevi', value: 'games' },
                   { name: '🎙️ Ses Kanalı Görevi', value: 'voice' }
               )
        )
        .addStringOption(opt => opt.setName('baslik').setDescription('Görev başlığı (Örn: VIP Sohbet)').setRequired(true))
        .addStringOption(opt => opt.setName('aciklama').setDescription('Görev açıklaması (Örn: 50 mesaj gönder)').setRequired(true))
        .addIntegerOption(opt => opt.setName('hedef').setDescription('Tamamlanması gereken miktar (Örn: 50)').setRequired(true).setMinValue(1))
        .addIntegerOption(opt => opt.setName('para_odulu').setDescription('Kazanılacak para ödülü').setRequired(true).setMinValue(1))
        .addIntegerOption(opt => opt.setName('xp_odulu').setDescription('Kazanılacak XP ödülü').setRequired(true).setMinValue(1))
        .addRoleOption(opt => opt.setName('rol').setDescription('Görevin tanımlanacağı özel rol (Boş bırakılırsa herkese verilir)').setRequired(false)),

    async execute(interaction) {
        await interaction.deferReply().catch(() => {});

        const isOwner = interaction.guild?.ownerId === interaction.user.id;
        const isAdmin = interaction.member?.permissions?.has(PermissionFlagsBits.Administrator);

        if (!isOwner && !isAdmin) {
            return interaction.editReply({ content: '⛔ Bu komutu yalnızca sunucu yöneticileri kullanabilir!' }).catch(() => {});
        }

        const guildId = interaction.guildId;
        const questType = interaction.options.getString('tip');
        const title = interaction.options.getString('baslik');
        const description = interaction.options.getString('aciklama');
        const targetCount = interaction.options.getInteger('hedef');
        const rewardCoins = interaction.options.getInteger('para_odulu');
        const rewardXp = interaction.options.getInteger('xp_odulu');
        const targetRole = interaction.options.getRole('rol');

        const roleId = targetRole ? targetRole.id : 'everyone';

        try {
            await RoleQuestTemplate.create({
                guildId,
                roleId,
                questType,
                title,
                description,
                targetCount,
                rewardCoins,
                rewardXp
            });

            const embed = new EmbedBuilder()
                .setColor(0x57F287)
                .setTitle('✅ Yeni Görev Şablonu Oluşturuldu!')
                .setDescription(`Görev başarıyla eklendi. Kullanıcılar **/quests** yazdığında rollerine uygun olarak yüklenecektir.`)
                .addFields(
                    { name: '🎯 Görev Başlığı', value: title, inline: true },
                    { name: '🎭 Hedef Rol', value: targetRole ? `<@&${targetRole.id}>` : '@everyone (Herkes)', inline: true },
                    { name: '📊 Hedef Sayı', value: `${targetCount} adet`, inline: true },
                    { name: '🎁 Ödüller', value: `+${rewardCoins.toLocaleString()} ${currency?.symbol || 'QC'} | +${rewardXp} XP`, inline: false },
                    { name: '📝 Açıklama', value: description, inline: false }
                )
                .setTimestamp();

            await interaction.editReply({ embeds: [embed] });
        } catch (error) {
            console.error('❌ [Addquest Hatası]:', error);
            await interaction.editReply({ content: '❌ Görev eklenirken veritabanı hatası oluştu.' });
        }
    }
};