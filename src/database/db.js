const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const mongoUri = process.env.MONGO_URI;

mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 15000
})
.then(() => console.log('MongoDB baglantisi basariyla kuruldu.'))
.catch(err => console.error('MongoDB baglanti hatasi:', err));

// 1. Kullanici Semasi
const userSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    guildId: { type: String, required: true },
    username: { type: String, default: 'Bilinmiyor' },
    avatar: { type: String, default: '' },
    xp: { type: Number, default: 0 },
    coins: { type: Number, default: 0 },
    voiceTime: { type: Number, default: 0 },
    messageCount: { type: Number, default: 0 },
    lastDaily: { type: Number, default: 0 },
    dailyStreak: { type: Number, default: 0 }
}, { timestamps: true });

userSchema.index({ userId: 1, guildId: 1 }, { unique: true });

// 2. Yoneticilerin Rollere Tanimladigi Gorev Sablonlari Semasi
const roleQuestTemplateSchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    roleId: { type: String, default: 'everyone' },
    questType: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    targetCount: { type: Number, required: true },
    rewardCoins: { type: Number, default: 100 },
    rewardXp: { type: Number, default: 50 }
}, { timestamps: true });

// 3. Kullanicinin Gunluk Gorev Ilerlemesi Semasi
const questSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    guildId: { type: String, required: true },
    roleId: { type: String, default: 'everyone' },
    assignedDate: { type: String, default: () => new Date().toISOString().split('T')[0] },
    questType: { type: String, required: true },
    title: { type: String, default: 'Gunluk Gorev' },
    description: { type: String, default: 'Gorevi tamamla' },
    targetCount: { type: Number, required: true },
    currentCount: { type: Number, default: 0 },
    rewardXp: { type: Number, required: true },
    rewardCoins: { type: Number, required: true },
    completed: { type: Boolean, default: false },
    claimed: { type: Boolean, default: false }
}, { timestamps: true });

// 4. Magaza Esyalari Semasi
const itemSchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    name: { type: String, required: true },
    description: { type: String, default: 'Aciklama yok' },
    price: { type: Number, required: true },
    roleId: { type: String, default: null }
}, { timestamps: true });

// 5. Envanter Semasi
const inventorySchema = new mongoose.Schema({
    userId: { type: String, required: true },
    guildId: { type: String, required: true },
    itemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    quantity: { type: Number, default: 1 }
}, { timestamps: true });

// 6. Sunucu Yapilandirma Semasi
const guildConfigSchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    isPremium: { type: Boolean, default: false },
    premiumTier: { type: String, default: 'free' },
    premiumSince: { type: Date, default: null },
    premiumExpiresAt: { type: Date, default: null },
    premiumPerks: {
        xpMultiplier: { type: Number, default: 1.0 },
        coinMultiplier: { type: Number, default: 1.0 },
        dailyBonusCoins: { type: Number, default: 0 },
        customRoleReward: { type: String, default: null },
        extraQuestSlots: { type: Number, default: 0 }
    },
    logChannelId: { type: String, default: null },
    paymentMethod: { type: String, default: null },
    lastInvoiceId: { type: String, default: null },
    paymentHistory: [{
        invoiceId: String,
        amount: Number,
        currency: String,
        status: String,
        createdAt: { type: Date, default: Date.now }
    }],
    referrals: [{
        guildId: String,
        invitedBy: String,
        invitedAt: { type: Date, default: Date.now }
    }]
}, { timestamps: true });

// 7. Cekilis (Giveaway) Semasi
const giveawaySchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    channelId: { type: String, required: true },
    messageId: { type: String, default: null },
    prize: { type: String, required: true },
    winners: { type: Number, default: 1 },
    endsAt: { type: Date, required: true },
    participants: [{ type: String }],
    createdBy: { type: String, required: true },
    ended: { type: Boolean, default: false }
}, { timestamps: true });

// 8. Bilet (Ticket) Semasi (Güncellenmiş Hali)
const ticketSchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    userId: { type: String, required: true },
    username: { type: String, default: 'Bilinmiyor' },
    channelId: { type: String, required: true },
    topic: { type: String, default: '' },
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
    messages: [
        {
            senderId: String,
            senderName: String,
            message: String,
            isAdmin: { type: Boolean, default: false },
            createdAt: { type: Date, default: Date.now }
        }
    ]
}, { timestamps: true });

// 9. Denetim Kaydi (Audit Log) Semasi
const auditLogSchema = new mongoose.Schema({
    guildId: { type: String, required: true, index: true },
    action: { type: String, required: true },
    actorId: { type: String, default: null },
    actorName: { type: String, default: '' },
    targetId: { type: String, default: null },
    targetName: { type: String, default: '' },
    coins: { type: Number, default: 0 },
    xp: { type: Number, default: 0 },
    itemId: { type: String, default: null },
    itemName: { type: String, default: '' },
    price: { type: Number, default: 0 },
    details: { type: String, default: '' }
}, { timestamps: true });

auditLogSchema.index({ guildId: 1, createdAt: -1 });

// Modellerin Tanimlanmasi
const User = mongoose.models.User || mongoose.model('User', userSchema);
const RoleQuestTemplate = mongoose.models.RoleQuestTemplate || mongoose.model('RoleQuestTemplate', roleQuestTemplateSchema);
const Quest = mongoose.models.Quest || mongoose.model('Quest', questSchema);
const Item = mongoose.models.Item || mongoose.model('Item', itemSchema);
const Inventory = mongoose.models.Inventory || mongoose.model('Inventory', inventorySchema);
const GuildConfig = mongoose.models.GuildConfig || mongoose.model('GuildConfig', guildConfigSchema);
const Giveaway = mongoose.models.Giveaway || mongoose.model('Giveaway', giveawaySchema);
const Ticket = mongoose.models.Ticket || mongoose.model('Ticket', ticketSchema);
const AuditLog = mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);

module.exports = {
    mongoose,
    User,
    RoleQuestTemplate,
    Quest,
    Item,
    Inventory,
    GuildConfig,
    Giveaway,
    Ticket,
    AuditLog
};