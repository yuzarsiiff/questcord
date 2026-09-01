const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { Item, User, Inventory, AuditLog } = require('../database/db');
const { currency } = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('buy')
        .setDescription('Mağazadan bir eşya satın alır.')
        .addStringOption(opt => 
            opt.setName('item')
               .setDescription('Satın alınacak eşyanın mağazadaki sıra numarası (1, 2) veya tam adı')
               .setRequired(true)
        ),

    async execute(interaction) {
        await interaction.deferReply().catch(() => {});

        const firstOption = interaction.options.data[0];
        const rawInput = firstOption ? firstOption.value : null;

        if (!rawInput && rawInput !== 0) {
            return interaction.editReply({ 
                content: '❌ Lütfen satın almak istediğiniz eşyanın adını veya sıra numarasını girin.' 
            }).catch(() => {});
        }

        const input = String(rawInput).trim();
        const userId = interaction.user.id;
        const guildId = interaction.guildId;

        try {
            let item = null;

            // 1. Durum: Kullanıcı sayı girdiyse (1, 2, 3...)
            if (/^\d+$/.test(input)) {
                const itemIndex = parseInt(input, 10) - 1;
                const allItems = await Item.find({ guildId }).sort({ createdAt: 1 });
                if (itemIndex >= 0 && itemIndex < allItems.length) {
                    item = allItems[itemIndex];
                }
            }

            // 2. Durum: İsme göre tam eşleşme
            if (!item) {
                item = await Item.findOne({ 
                    guildId, 
                    name: { $regex: new RegExp(`^${input}$`, 'i') } 
                });
            }

            // 3. Durum: İsmi içeren kayıtlar
            if (!item) {
                item = await Item.findOne({ 
                    guildId, 
                    name: { $regex: new RegExp(input, 'i') } 
                });
            }

            if (!item) {
                return interaction.editReply({ 
                    content: `❌ **"${input}"** adında veya numarasında bir eşya mağazada bulunamadı! Lütfen **/shop** listesini kontrol edin.` 
                }).catch(() => {});
            }

            let userDoc = await User.findOne({ userId, guildId });
            const userCoins = Number(userDoc?.coins) || 0;

            if (!userDoc || userCoins < item.price) {
                return interaction.editReply({ 
                    content: `❌ Yetersiz bakiye! Bu eşya **${item.price.toLocaleString()} ${currency?.symbol || 'QC'}** değerindedir (Mevcut bakiyeniz: **${userCoins.toLocaleString()} ${currency?.symbol || 'QC'}**).` 
                }).catch(() => {});
            }

            // Bakiyeyi düş
            userDoc.coins = userCoins - item.price;
            await userDoc.save();

            // Envantere ekle
            let invItem = await Inventory.findOne({ userId, guildId, itemId: item._id });
            if (invItem) {
                invItem.quantity = (Number(invItem.quantity) || 1) + 1;
                await invItem.save();
            } else {
                await Inventory.create({ userId, guildId, itemId: item._id, quantity: 1 });
            }

            // Rol varsa ver
            let roleGiven = false;
            if (item.roleId) {
                try {
                    const member = await interaction.guild.members.fetch(userId);
                    await member.roles.add(item.roleId);
                    roleGiven = true;
                } catch (e) {
                    console.error('Rol verme yetki hatası:', e);
                }
            }

            // --- SHOP PURCHASE AUDIT LOG ---
            try {
                await AuditLog.create({
                    guildId,
                    action: 'item_purchase',
                    actorId: userId,
                    actorName: interaction.user.globalName || interaction.user.username,
                    targetId: userId,
                    targetName: interaction.user.globalName || interaction.user.username,
                    itemId: item._id,
                    itemName: item.name,
                    price: item.price,
                    details: `${interaction.user.username} purchased ${item.name} for ${item.price} QC`
                });
            } catch (logErr) {
                console.error('Shop purchase audit log error:', logErr.message);
            }
            // -------------------------------

            const embed = new EmbedBuilder()
                .setColor(0x57F287)
                .setTitle('🎉 Satın Alma Başarılı!')
                .setDescription(`Tebrikler! **${item.name}** eşyasını **${item.price.toLocaleString()} ${currency?.symbol || 'QC'}** karşılığında satın aldınız!${roleGiven ? '\n🎭 İlgili rol profilinize tanımlandı!' : ''}\n💰 Kalan Bakiye: **${userDoc.coins.toLocaleString()} ${currency?.symbol || 'QC'}**`)
                .setTimestamp();

            await interaction.editReply({ embeds: [embed] });
        } catch (error) {
            console.error('❌ [Buy Hatası]:', error);
            await interaction.editReply({ content: '❌ Satın alma işlemi sırasında bir hata oluştu.' });
        }
    }
};