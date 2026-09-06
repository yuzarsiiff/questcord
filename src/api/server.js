const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const { EmbedBuilder } = require('discord.js');
const { RoleQuestTemplate, Item, User, Quest, AuditLog, Ticket, GuildConfig } = require('../database/db');

// Sunucunun premium seviyesini ve haklarını veritabanından çeken fonksiyon
async function getGuildTier(guildId) {
    const config = await GuildConfig.findOne({ guildId });
    if (!config) return 0; // Kayıt yoksa varsayılan Free (0)
    
    // Eğer süresi dolmuşsa free'ye düşür
    if (config.premiumExpiresAt && new Date() > config.premiumExpiresAt) {
        return 0;
    }
    
    if (config.premiumTier === 'tier1' || config.premiumTier === 1) return 1;
    if (config.premiumTier === 'tier2' || config.premiumTier === 2) return 2;
    if (config.premiumTier === 'tier3' || config.premiumTier === 3) return 3;
    
    return config.isPremium ? 1 : 0;
}

function startApiServer(client) {
    const app = express();
    const PORT = process.env.API_PORT || 5000;

    // --- HTTP GÜVENLİK BAŞLIKLARI (HELMET) ---
    app.use(helmet());

    // --- GÜVENLİ CORS YAPILANDIRMASI ---
    const allowedOrigins = [
        'http://localhost:3000',          // Yerel bilgisayar testi için
        'http://77.90.53.245:3000'        // Sunucu IP adresin
    ];

    app.use(cors({
        origin: function (origin, callback) {
            if (!origin || allowedOrigins.indexOf(origin) !== -1) {
                callback(null, true);
            } else {
                callback(new Error('CORS Politikası Nedeniyle Engellendi!'));
            }
        },
        credentials: true,                        
        methods: ['GET', 'POST', 'DELETE', 'PUT'], 
        allowedHeaders: ['Content-Type', 'Authorization', 'x-admin-id'] 
    }));

    app.use(express.json());

    // --- RATE LIMITER KORUMALARI ---
    const generalLimiter = rateLimit({
        windowMs: 15 * 60 * 1000, 
        max: 300, 
        standardHeaders: true,
        legacyHeaders: false,
        message: { success: false, error: 'Çok fazla istek gönderdiniz. Lütfen 15 dakika sonra tekrar deneyin.' }
    });

    const strictLimiter = rateLimit({
        windowMs: 60 * 1000,
        max: 20,
        message: { success: false, error: 'Çok hızlı işlem yaptınız! Lütfen birkaç saniye bekleyin.' }
    });

    app.use('/api/', generalLimiter);

    // Botun bulundugu sunucular listesi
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
            if (!guild) return res.status(404).json({ success: false, message: 'Sunucu bulunamadi.' });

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

    // --- GÜVENLİ GÖREV API'LERİ ---
    app.get('/api/guilds/:guildId/quests', async (req, res) => {
        try {
            const quests = await RoleQuestTemplate.find({ guildId: req.params.guildId });
            res.json({ success: true, data: quests });
        } catch (err) {
            res.status(500).json({ success: false, error: err.message });
        }
    });

    app.post('/api/guilds/:guildId/quests', strictLimiter, async (req, res) => {
        try {
            const { guildId } = req.params;
            const { questType, title, description, targetCount, rewardCoins, rewardXp, roleId, adminId } = req.body;

            if (!adminId) return res.status(401).json({ success: false, error: 'Yetkilendirme kimligi (adminId) eksik.' });

            const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
            if (!guild) return res.status(404).json({ success: false, error: 'Sunucu bulunamadi.' });

            const adminMember = await guild.members.fetch(adminId).catch(() => null);
            if (!adminMember || !adminMember.permissions.has('Administrator')) {
                return res.status(403).json({ success: false, error: 'Bu islemi gerceklestirmek icin sunucuda Yonetici yetkisine sahip olmalisiniz.' });
            }

            // --- PREMIUM SINIR KONTROLÜ ---
            const tier = await getGuildTier(guildId);
            const currentQuestsCount = await RoleQuestTemplate.countDocuments({ guildId });

            // Free (Tier 0) kullanıcılar en fazla 3 görev ekleyebilir
            if (tier === 0 && currentQuestsCount >= 3) {
                return res.status(403).json({ 
                    success: false, 
                    error: 'Ücretsiz sürümde en fazla 3 görev ekleyebilirsiniz. Sınırsız görev için sunucunuzu Premium yükseltin!' 
                });
            }
            // -----------------------------

            const newQuest = await RoleQuestTemplate.create({
                guildId,
                roleId: roleId || 'everyone',
                questType,
                title,
                description,
                targetCount: Number(targetCount),
                rewardCoins: Number(rewardCoins) || 0,
                rewardXp: Number(rewardXp) || 0
            });
            
            // Audit log for quest creation
            try {
                let actorName = adminMember.user.globalName || adminMember.user.username;
                await AuditLog.create({
                    guildId,
                    action: 'quest_create',
                    actorId: adminId,
                    actorName: actorName,
                    targetId: newQuest._id,
                    targetName: newQuest.title,
                    details: `Created quest: ${newQuest.title}`
                });
            } catch (logErr) {
                console.error('Quest create audit log error:', logErr.message);
            }
            
            res.status(201).json({ success: true, data: newQuest });
        } catch (err) {
            res.status(400).json({ success: false, error: err.message });
        }
    });

    app.delete('/api/guilds/:guildId/quests/:templateId', strictLimiter, async (req, res) => {
        try {
            const { guildId, templateId } = req.params;
            const adminId = req.headers['x-admin-id'] || req.query.adminId || req.body.adminId;

            if (!adminId) return res.status(401).json({ success: false, error: 'Yetkilendirme kimligi (adminId) eksik.' });

            const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
            if (!guild) return res.status(404).json({ success: false, error: 'Sunucu bulunamadi.' });

            const adminMember = await guild.members.fetch(adminId).catch(() => null);
            if (!adminMember || !adminMember.permissions.has('Administrator')) {
                return res.status(403).json({ success: false, error: 'Bu islemi gerceklestirmek icin sunucuda Yonetici yetkisine sahip olmalisiniz.' });
            }

            const template = await RoleQuestTemplate.findByIdAndDelete(templateId);
            if (template) {
                await Quest.deleteMany({ guildId, title: template.title });
                
                // Audit log for quest deletion
                try {
                    let actorName = adminMember.user.globalName || adminMember.user.username;
                    await AuditLog.create({
                        guildId,
                        action: 'quest_delete',
                        actorId: adminId,
                        actorName: actorName,
                        targetId: template._id,
                        targetName: template.title,
                        details: `Deleted quest: ${template.title}`
                    });
                } catch (logErr) {
                    console.error('Quest delete audit log error:', logErr.message);
                }
                
                res.json({ success: true, message: 'Gorev silindi.' });
            }
        } catch (err) {
            res.status(500).json({ success: false, error: err.message });
        }
    });

    // --- GÜVENLİ MAĞAZA API'LERİ ---
    app.get('/api/guilds/:guildId/shop', async (req, res) => {
        try {
            const items = await Item.find({ guildId: req.params.guildId });
            res.json({ success: true, data: items });
        } catch (err) {
            res.status(500).json({ success: false, error: err.message });
        }
    });

    app.post('/api/guilds/:guildId/shop', strictLimiter, async (req, res) => {
        try {
            const { name, description, price, roleId, adminId } = req.body;
            const guildId = req.params.guildId;

            if (!adminId) return res.status(401).json({ success: false, error: 'Yetkilendirme kimligi (adminId) eksik.' });

            const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
            if (!guild) return res.status(404).json({ success: false, error: 'Sunucu bulunamadi.' });

            const adminMember = await guild.members.fetch(adminId).catch(() => null);
            if (!adminMember || !adminMember.permissions.has('Administrator')) {
                return res.status(403).json({ success: false, error: 'Bu islemi gerceklestirmek icin sunucuda Yonetici yetkisine sahip olmalisiniz.' });
            }

            // --- PREMIUM SINIR KONTROLÜ (Mağaza için max 3 ürün) ---
            const tier = await getGuildTier(guildId);
            const currentItemsCount = await Item.countDocuments({ guildId });

            if (tier === 0 && currentItemsCount >= 3) {
                return res.status(403).json({ 
                    success: false, 
                    error: 'Ücretsiz sürümde mağazaya en fazla 3 ürün ekleyebilirsiniz. Sınırsız ürün için sunucunuzu Premium yükseltin!' 
                });
            }
            // -----------------------------------------------------

            const newItem = await Item.create({
                guildId,
                name,
                description,
                price: Number(price),
                roleId: roleId === 'none' || !roleId ? null : roleId
            });

            try {
                let actorName = adminMember.user.globalName || adminMember.user.username;
                await AuditLog.create({
                    guildId,
                    action: 'item_create',
                    actorId: adminId,
                    actorName: actorName,
                    itemName: name,
                    price: Number(price),
                    details: `Created shop item: ${name} (${price} QC)`
                });
            } catch (logErr) {
                console.error('Shop audit log error:', logErr.message);
            }

            res.status(201).json({ success: true, data: newItem });
        } catch (err) {
            res.status(400).json({ success: false, error: err.message });
        }
    });

    app.delete('/api/guilds/:guildId/shop/:itemId', strictLimiter, async (req, res) => {
        try {
            const { guildId, itemId } = req.params;
            const adminId = req.headers['x-admin-id'] || req.query.adminId || req.body.adminId;

            if (!adminId) return res.status(401).json({ success: false, error: 'Yetkilendirme kimligi (adminId) eksik.' });

            const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
            if (!guild) return res.status(404).json({ success: false, error: 'Sunucu bulunamadi.' });

            const adminMember = await guild.members.fetch(adminId).catch(() => null);
            if (!adminMember || !adminMember.permissions.has('Administrator')) {
                return res.status(403).json({ success: false, error: 'Bu islemi gerceklestirmek icin sunucuda Yonetici yetkisine sahip olmalisiniz.' });
            }

            const deletedItem = await Item.findByIdAndDelete(itemId);
            
            if (deletedItem) {
                try {
                    let actorName = adminMember.user.globalName || adminMember.user.username;
                    await AuditLog.create({
                        guildId,
                        action: 'item_delete',
                        actorId: adminId,
                        actorName: actorName,
                        itemName: deletedItem.name,
                        price: deletedItem.price,
                        details: `Deleted shop item: ${deletedItem.name}`
                    });
                } catch (logErr) {
                    console.error('Shop delete audit log error:', logErr.message);
                }
            }

            res.json({ success: true, message: 'Esya silindi.' });
        } catch (err) {
            res.status(500).json({ success: false, error: err.message });
        }
    });

    // --- GÜVENLİ TICKET API'LERİ (Premium Zorunlu) ---
    app.get('/api/guilds/:guildId/tickets', async (req, res) => {
        try {
            const { guildId } = req.params;
            const { adminId } = req.query;

            if (!adminId) return res.status(401).json({ success: false, error: 'Yetkilendirme kimligi eksik.' });

            const tier = await getGuildTier(guildId);
            if (tier === 0) {
                return res.status(403).json({ success: false, error: 'Web üzerinden Ticket yönetimi yalnızca Premium sunucular için aktiftir!' });
            }

            const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
            if (!guild) return res.status(404).json({ success: false, error: 'Sunucu bulunamadi.' });

            const adminMember = await guild.members.fetch(adminId).catch(() => null);
            if (!adminMember || !adminMember.permissions.has('Administrator')) {
                return res.status(403).json({ success: false, error: 'Yönetici yetkiniz yok.' });
            }

            const tickets = await Ticket.find({ guildId }).sort({ createdAt: -1 });
            res.json({ success: true, data: tickets });
        } catch (err) {
            res.status(500).json({ success: false, error: err.message });
        }
    });

    // Siteden yazılan mesajı hem veritabanına kaydet hem Discord kanalına ilet
    app.post('/api/guilds/:guildId/tickets/:ticketId/messages', strictLimiter, async (req, res) => {
        try {
            const { guildId, ticketId } = req.params;
            const { message, adminId } = req.body;

            if (!adminId || !message) return res.status(400).json({ success: false, error: 'Eksik parametre.' });

            const tier = await getGuildTier(guildId);
            if (tier === 0) {
                return res.status(403).json({ success: false, error: 'Web üzerinden Ticket yönetimi yalnızca Premium sunucular için aktiftir!' });
            }

            const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
            if (!guild) return res.status(404).json({ success: false, error: 'Sunucu bulunamadi.' });

            const adminMember = await guild.members.fetch(adminId).catch(() => null);
            if (!adminMember || !adminMember.permissions.has('Administrator')) {
                return res.status(403).json({ success: false, error: 'Yönetici yetkiniz yok.' });
            }

            const ticket = await Ticket.findById(ticketId);
            if (!ticket) return res.status(404).json({ success: false, error: 'Ticket bulunamadı.' });

            const adminName = adminMember.user.globalName || adminMember.user.username;

            ticket.messages.push({
                senderId: adminId,
                senderName: adminName,
                message,
                isAdmin: true
            });

            await ticket.save();

            // Canlı olarak Discord kanalına gönder
            try {
                const channel = guild.channels.cache.get(ticket.channelId) || await guild.channels.fetch(ticket.channelId).catch(() => null);
                if (channel) {
                    const embed = new EmbedBuilder()
                        .setColor('#5865F2')
                        .setAuthor({ name: `Staff: ${adminName}`, iconURL: adminMember.user.displayAvatarURL() })
                        .setDescription(message)
                        .setTimestamp();
                    
                    await channel.send({ embeds: [embed] });
                } else {
                    console.log('Discord kanalı bulunamadı veya silinmiş:', ticket.channelId);
                }
            } catch (discordErr) {
                console.error('Discord kanala mesaj iletilemedi:', discordErr.message);
            }

            res.json({ success: true, data: ticket });
        } catch (err) {
            res.status(500).json({ success: false, error: err.message });
        }
    });

    // Siteden ticket kapatma ve Discord kanalını silme
    app.post('/api/guilds/:guildId/tickets/:ticketId/close', strictLimiter, async (req, res) => {
        try {
            const { guildId, ticketId } = req.params;
            const { adminId } = req.body;

            if (!adminId) return res.status(400).json({ success: false, error: 'Eksik parametre.' });

            const tier = await getGuildTier(guildId);
            if (tier === 0) {
                return res.status(403).json({ success: false, error: 'Web üzerinden Ticket yönetimi yalnızca Premium sunucular için aktiftir!' });
            }

            const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
            if (!guild) return res.status(404).json({ success: false, error: 'Sunucu bulunamadi.' });

            const adminMember = await guild.members.fetch(adminId).catch(() => null);
            if (!adminMember || !adminMember.permissions.has('Administrator')) {
                return res.status(403).json({ success: false, error: 'Yönetici yetkiniz yok.' });
            }

            const ticket = await Ticket.findById(ticketId);
            if (!ticket) return res.status(404).json({ success: false, error: 'Ticket bulunamadı.' });

            ticket.status = 'closed';
            await ticket.save();

            try {
                const channel = guild.channels.cache.get(ticket.channelId) || await guild.channels.fetch(ticket.channelId).catch(() => null);
                if (channel) {
                    await channel.delete();
                }
            } catch (e) {
                console.error('Discord kanalı silinemedi:', e.message);
            }

            res.json({ success: true, message: 'Ticket kapatıldı ve kanal silindi.' });
        } catch (err) {
            res.status(500).json({ success: false, error: err.message });
        }
    });

    // Kullanici API'leri
    app.get('/api/guilds/:guildId/users', async (req, res) => {
        try {
            const users = await User.find({ guildId: req.params.guildId }).sort({ coins: -1 }).limit(50);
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
                return { ...u.toObject(), username: null, globalName: null, avatar: null };
            }));
            res.json({ success: true, data: enrichedUsers });
        } catch (err) {
            res.status(500).json({ success: false, error: err.message });
        }
    });

    // Discord sunucu uyelerini listeleme
    app.get('/api/guilds/:guildId/members', async (req, res) => {
        try {
            const guild = client.guilds.cache.get(req.params.guildId) || await client.guilds.fetch(req.params.guildId).catch(() => null);
            if (!guild) return res.status(404).json({ success: false, error: 'Sunucu bulunamadi.' });
            await guild.members.fetch().catch(() => null);
            const members = guild.members.cache.map(m => ({
                id: m.user.id,
                username: m.user.username,
                globalName: m.user.globalName || m.user.username,
                avatar: m.user.displayAvatarURL({ dynamic: true, size: 64 }),
                bot: m.user.bot,
                nickname: m.nickname
            })).filter(m => !m.bot);
            res.json({ success: true, data: members });
        } catch (err) {
            res.status(500).json({ success: false, error: err.message });
        }
    });

    // Kullanici Bakiye / XP Ekleme veya Cikarma
    app.post('/api/guilds/:guildId/users/:userId/adjust', strictLimiter, async (req, res) => {
        try {
            const { guildId, userId } = req.params;
            const { coins, xp, adminId, action } = req.body;

            if (!adminId) return res.status(401).json({ success: false, error: 'Yetkilendirme kimligi (adminId) eksik.' });

            const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
            if (!guild) return res.status(404).json({ success: false, error: 'Sunucu bulunamadi.' });

            const adminMember = await guild.members.fetch(adminId).catch(() => null);
            if (!adminMember || !adminMember.permissions.has('Administrator')) {
                return res.status(403).json({ success: false, error: 'Bu islemi gerceklestirmek icin sunucuda Yonetici (Administrator) yetkisine sahip olmalisiniz.' });
            }

            const userDoc = await User.findOne({ userId: userId, guildId: guildId });
            const currentCoins = userDoc?.coins || 0;
            const currentXp = userDoc?.xp || 0;

            let newCoins = currentCoins;
            let newXp = currentXp;
            const coinDelta = Number(coins) || 0;
            const xpDelta = Number(xp) || 0;

            if (action === 'add') {
                if (coinDelta) newCoins = currentCoins + coinDelta;
                if (xpDelta) newXp = currentXp + xpDelta;
            } else if (action === 'remove') {
                if (coinDelta) newCoins = Math.max(0, currentCoins - coinDelta);
                if (xpDelta) newXp = Math.max(0, currentXp - xpDelta);
            } else {
                if (coinDelta) newCoins = coinDelta;
                if (xpDelta) newXp = xpDelta;
            }

            const updatedUser = await User.findOneAndUpdate(
                { userId: userId, guildId: guildId },
                { $set: { coins: newCoins, xp: newXp } },
                { upsert: true, returnDocument: 'after' }
            );

            try {
                const logAction = action === 'add' ? (coinDelta && xpDelta ? 'coins_xp_add' : coinDelta ? 'coins_add' : 'xp_add') : (coinDelta && xpDelta ? 'coins_xp_remove' : coinDelta ? 'coins_remove' : 'xp_remove');
                await AuditLog.create({
                    guildId,
                    action: logAction,
                    actorId: adminId,
                    actorName: adminMember.user.globalName || adminMember.user.username,
                    targetId: userId,
                    targetName: userDoc?.username || '',
                    coins: coinDelta,
                    xp: xpDelta,
                    details: action === 'add' ? `+${coinDelta} coin, +${xpDelta} XP` : `-${coinDelta} coin, -${xpDelta} XP`
                });
            } catch (logErr) { console.error('Audit log yazilamadi:', logErr.message); }

            res.json({ success: true, data: updatedUser });
        } catch (err) {
            console.error('Kullanici bakiye guncelleme hatasi:', err);
            res.status(500).json({ success: false, error: err.message });
        }
    });

    // Denetim Kayitlari (Audit Logs - Premium Zorunlu)
    app.get('/api/guilds/:guildId/audit-logs', async (req, res) => {
        try {
            const { guildId } = req.params;
            const { adminId, limit = 100, action: actionFilter } = req.query;

            if (!adminId) return res.status(401).json({ success: false, error: 'Yetkilendirme kimligi (adminId) eksik.' });

            const tier = await getGuildTier(guildId);
            if (tier === 0) {
                return res.status(403).json({ success: false, error: 'Denetim kayıtları (Audit Logs) yalnızca Premium sunucular için kullanılabilir!' });
            }

            const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
            if (!guild) return res.status(404).json({ success: false, error: 'Sunucu bulunamadi.' });

            const adminMember = await guild.members.fetch(adminId).catch(() => null);
            if (!adminMember || !adminMember.permissions.has('Administrator')) {
                return res.status(403).json({ success: false, error: 'Bu islemi gerceklestirmek icin sunucuda Yonetici (Administrator) yetkisine sahip olmalisiniz.' });
            }

            const filter = { guildId };
            if (actionFilter && actionFilter !== 'all') filter.action = actionFilter;

            const logs = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(Math.min(Number(limit) || 100, 500));
            res.json({ success: true, data: logs });
        } catch (err) {
            res.status(500).json({ success: false, error: err.message });
        }
    });

    app.listen(PORT, '0.0.0.0', () => {
        console.log(`[REST API] 0.0.0.0:${PORT} portunda hazir.`);
    });
}

module.exports = startApiServer;