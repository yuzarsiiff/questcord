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
            const guild = client.guilds.cache.get(req.params.guildId) || await client.guilds.fetch(req.params.guildId).catch(() => null);
            const users = await User.find({ guildId: req.params.guildId }).sort({ coins: -1 }).limit(50);
            
            // Her kullanıcıya Discord'dan avatar ve username bilgisi ekle
            const enrichedUsers = await Promise.all(users.map(async (u) => {
                try {
                    const discordUser = await client.users.fetch(u.userId).catch(() => null);
                    if (discordUser) {
                        return {
                            ...u.toObject(),
                            username: discordUser.username,
                            globalName: discordUser.globalName || discordUser.username,
                            avatar: discordUser.displayAvatarURL({ dynamic: true, size: 64 })
                        };
                    }
                } catch (e) {}
                return {
                    ...u.toObject(),
                    username: null,
                    globalName: null,
                    avatar: null
                };
            }));
            
            res.json({ success: true, data: enrichedUsers });
        } catch (err) {
            res.status(500).json({ success: false, error: err.message });
        }
    });

    // Discord sunucu üyelerini listeleme (Admin Paneli için)
    app.get('/api/guilds/:guildId/members', async (req, res) => {
        try {
            const guild = client.guilds.cache.get(req.params.guildId) || await client.guilds.fetch(req.params.guildId).catch(() => null);
            if (!guild) return res.status(404).json({ success: false, error: 'Sunucu bulunamadı.' });
            
            // Üyeleri çek
            await guild.members.fetch().catch(() => null);
            
            const members = guild.members.cache.map(m => ({
                id: m.user.id,
                username: m.user.username,
                globalName: m.user.globalName || m.user.username,
                avatar: m.user.displayAvatarURL({ dynamic: true, size: 64 }),
                bot: m.user.bot,
                nickname: m.nickname
            })).filter(m => !m.bot); // Botları filtrele
            
            res.json({ success: true, data: members });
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

    // Kullanıcı Bakiye / XP Ekleme veya Çıkarma (Sadece Sunucu Yöneticisi)
    app.post('/api/guilds/:guildId/users/:userId/adjust', async (req, res) => {
        try {
            const { guildId, userId } = req.params;
            const { coins, xp, adminId, action } = req.body;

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

            // 4. Mevcut kullanıcı verisini bul
            let userDoc = await User.findOne({ userId: userId, guildId: guildId });
            
            // 5. Yeni değerleri hesapla
            const currentCoins = userDoc?.coins || 0;
            const currentXp = userDoc?.xp || 0;
            
            let newCoins = currentCoins;
            let newXp = currentXp;

            if (action === 'add') {
                if (coins !== undefined) newCoins = currentCoins + Number(coins);
                if (xp !== undefined) newXp = currentXp + Number(xp);
            } else if (action === 'remove') {
                if (coins !== undefined) newCoins = Math.max(0, currentCoins - Number(coins));
                if (xp !== undefined) newXp = Math.max(0, currentXp - Number(xp));
            } else {
                // set - doğrudan ayarla
                if (coins !== undefined) newCoins = Number(coins);
                if (xp !== undefined) newXp = Number(xp);
            }

            // 6. Güncelle
            const updatedUser = await User.findOneAndUpdate(
                { userId: userId, guildId: guildId },
                { $set: { coins: newCoins, xp: newXp } },
                { upsert: true, returnDocument: 'after' }
            );

            res.json({ success: true, data: updatedUser });
        } catch (err) {
            console.error('Kullanıcı bakiye güncelleme hatası:', err);
            res.status(500).json({ success: false, error: err.message });
        }
    });

    app.listen(PORT, '0.0.0.0', () => {
        console.log(`[REST API] 0.0.0.0:${PORT} portunda hazir.`);
    });
}

module.exports = startApiServer;