const { User, Quest } = require('../database/db');

const cooldowns = new Set();

module.exports = {
    name: 'messageCreate',
    async execute(message) {
        if (message.author.bot || !message.guild) return;

        const userId = message.author.id;
        const guildId = message.guild.id;
        const today = new Date().toISOString().split('T')[0];

        try {
            // 1. Kullanıcıyı güncelle veya oluştur, mesaj sayısını artır
            await User.findOneAndUpdate(
                { userId, guildId },
                { 
                    $inc: { messageCount: 1 },
                    $set: { 
                        username: message.author.username, 
                        avatar: message.author.displayAvatarURL({ size: 128 }) 
                    }
                },
                { upsert: true }
            );

            // 2. Günlük mesaj görevini ilerlet (Kayıt yoksa otomatik başlatır)
            await Quest.findOneAndUpdate(
                { userId, guildId, questType: 'messages', assignedDate: today, completed: false },
                { 
                    $inc: { currentCount: 1 },
                    $setOnInsert: {
                        title: '💬 Sohbet Zamanı',
                        description: 'Sunucuda 20 mesaj gönder',
                        targetCount: 20,
                        rewardCoins: 150,
                        rewardXp: 50,
                        completed: false
                    }
                },
                { upsert: true }
            );

            // 3. XP ve Para Cooldown kontrolü (1 dakika)
            if (cooldowns.has(userId)) return;

            const xpEarned = Math.floor(Math.random() * 11) + 15; // 15-25 XP
            const coinsEarned = Math.floor(Math.random() * 6) + 5; // 5-10 QC

            const updatedUser = await User.findOneAndUpdate(
                { userId, guildId },
                { $inc: { xp: xpEarned, coins: coinsEarned } },
                { returnDocument: 'after', upsert: true }
            );

            cooldowns.add(userId);
            setTimeout(() => cooldowns.delete(userId), 60000);

            // 4. Seviye atlama kontrolü
            if (updatedUser && typeof updatedUser.xp === 'number') {
                const currentLevel = Math.floor(0.1 * Math.sqrt(updatedUser.xp));
                const prevLevel = Math.floor(0.1 * Math.sqrt(Math.max(0, updatedUser.xp - xpEarned)));

                if (currentLevel > prevLevel) {
                    message.channel.send(`🎉 Tebrikler ${message.author}! Seviye atladın: **Seviye ${currentLevel}**!`).catch(() => {});
                }
            }
        } catch (err) {
            console.error('❌ [messageCreate Mongo Hatası]:', err);
        }
    }
};