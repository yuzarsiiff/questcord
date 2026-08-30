const express = require('express');
const cors = require('cors');
const { RoleQuestTemplate, Item, User, Quest } = require('../database/db');

function startApiServer(client) {
    const app = express();
    const PORT = process.env.API_PORT || 5000;

    app.use(cors({ origin: '*' }));
    app.use(express.json());

    // Botun bulunduğu sunucular listesi
    app.get('/api/guilds', (req, res) => {
        try {
            const guilds = client.guilds.cache.map(g => ({
                id: g.id,
                name: g.name,
                icon: g.iconURL({ dynamic: true }) || 'https://cdn.discordapp.com/embed/avatars/0.png',
                memberCount: g.memberCount
            }));
            res.json({ success: true, guilds });
        } catch (err) {
            res.status(500).json({ success: false, error: err.message });
        }
    });

    // Sunucu ve bot bilgisi
    app.get('/api/guilds/:guildId', async (req, res) => {
        try {
            const guild = client.guilds.cache.get(req.params.guildId) || await client.guilds.fetch(req.params.guildId).catch(() => null);
            if (!guild) return res.status(404).json({ success: false, message: 'Sunucu bulunamadı.' });

            const roles = guild.roles.cache
                .filter(r => r.name !== '@everyone')
                .map(r => ({ id: r.id, name: r.name, color: r.hexColor }));

            res.json({
                success: true,
                guild: {
                    id: guild.id,
                    name: guild.name,
                    icon: guild.iconURL({ dynamic: true }),
                    memberCount: guild.memberCount
                },
                roles
            });
        } catch (err) {
            res.status(500).json({ success: false, error: err.message });
        }
    });

    // Görev API'leri
    app.get('/api/guilds/:guildId/quests', async (req, res) => {
        try {
            const quests = await RoleQuestTemplate.find({ guildId: req.params.guildId });
            res.json({ success: true, data: quests });
        } catch (err) {
            res.status(500).json({ success: false, error: err.message });
        }
    });

    app.post('/api/guilds/:guildId/quests', async (req, res) => {
        try {
            const { questType, title, description, targetCount, rewardCoins, rewardXp, roleId } = req.body;
            const newQuest = await RoleQuestTemplate.create({
                guildId: req.params.guildId,
                roleId: roleId || 'everyone',
                questType,
                title,
                description,
                targetCount: Number(targetCount),
                rewardCoins: Number(rewardCoins) || 0,
                rewardXp: Number(rewardXp) || 0
            });
            res.status(201).json({ success: true, data: newQuest });
        } catch (err) {
            res.status(400).json({ success: false, error: err.message });
        }
    });

    app.delete('/api/guilds/:guildId/quests/:templateId', async (req, res) => {
        try {
            const template = await RoleQuestTemplate.findByIdAndDelete(req.params.templateId);
            if (template) {
                await Quest.deleteMany({ guildId: req.params.guildId, title: template.title });
            }
            res.json({ success: true, message: 'Görev silindi.' });
        } catch (err) {
            res.status(500).json({ success: false, error: err.message });
        }
    });

    // Mağaza API'leri
    app.get('/api/guilds/:guildId/shop', async (req, res) => {
        try {
            const items = await Item.find({ guildId: req.params.guildId });
            res.json({ success: true, data: items });
        } catch (err) {
            res.status(500).json({ success: false, error: err.message });
        }
    });

    app.post('/api/guilds/:guildId/shop', async (req, res) => {
        try {
            const { name, description, price, roleId } = req.body;
            const newItem = await Item.create({
                guildId: req.params.guildId,
                name,
                description,
                price: Number(price),
                roleId: roleId === 'none' || !roleId ? null : roleId
            });
            res.status(201).json({ success: true, data: newItem });
        } catch (err) {
            res.status(400).json({ success: false, error: err.message });
        }
    });

    app.delete('/api/guilds/:guildId/shop/:itemId', async (req, res) => {
        try {
            await Item.findByIdAndDelete(req.params.itemId);
            res.json({ success: true, message: 'Eşya silindi.' });
        } catch (err) {
            res.status(500).json({ success: false, error: err.message });
        }
    });

    // Kullanıcı API'leri
    app.get('/api/guilds/:guildId/users', async (req, res) => {
        try {
            const users = await User.find({ guildId: req.params.guildId }).sort({ coins: -1 }).limit(50);
            res.json({ success: true, data: users });
        } catch (err) {
            res.status(500).json({ success: false, error: err.message });
        }
    });

    // Kullanıcı Bakiye / XP Güncelleme (Sadece Sunucu Yöneticisi)
    app.patch('/api/guilds/:guildId/users/:userId', async (req, res) => {
        try {
            const { guildId, userId } = req.params;
            const { coins, xp, adminId } = req.body;

            // 1. Yönetici kimliği gönderilmiş mi kontrol et
            if (!adminId) {
                return res.status(401).json({ success: false, error: 'Yetkilendirme kimliği (adminId) eksik.' });
            }

            // 2. Sunucuyu Discord üzerinden bul
            const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
            if (!guild) {
                return res.status(404).json({ success: false, error: 'Sunucu bulunamadı.' });
            }

            // 3. İstek atan kişinin Administrator yetkisini doğrula
            const adminMember = await guild.members.fetch(adminId).catch(() => null);
            if (!adminMember || !adminMember.permissions.has('Administrator')) {
                return res.status(403).json({ success: false, error: 'Bu işlemi gerçekleştirmek için sunucuda Yönetici (Administrator) yetkisine sahip olmalısınız.' });
            }

            // 4. Güncelleme verilerini hazırla
            const updateData = {};
            if (coins !== undefined) updateData.coins = Number(coins);
            if (xp !== undefined) updateData.xp = Number(xp);

            const updatedUser = await User.findOneAndUpdate(
                { userId: userId, guildId: guildId },
                { $set: updateData },
                { upsert: true, returnDocument: 'after' }
            );

            res.json({ success: true, data: updatedUser });
        } catch (err) {
            console.error('Kullanıcı güncelleme hatası:', err);
            res.status(500).json({ success: false, error: err.message });
        }
    });

    app.listen(PORT, '0.0.0.0', () => {
        console.log(`[REST API] 0.0.0.0:${PORT} portunda hazir.`);
    });
}

module.exports = startApiServer;