const { User, Quest } = require('../database/db');

const voiceSessions = new Map();

module.exports = {
    name: 'voiceStateUpdate',
    async execute(oldState, newState) {
        const userId = newState.id;
        const guildId = newState.guild.id;
        const member = newState.member;

        if (member && member.user.bot) return;

        // Ses kanalına giriş
        if (!oldState.channelId && newState.channelId) {
            voiceSessions.set(userId, Date.now());
        }
        // Ses kanalından çıkış
        else if (oldState.channelId && !newState.channelId) {
            const joinTime = voiceSessions.get(userId);
            if (!joinTime) return;

            const durationMillis = Date.now() - joinTime;
            const minutes = Math.floor(durationMillis / (1000 * 60));
            voiceSessions.delete(userId);

            if (minutes > 0) {
                const today = new Date().toISOString().split('T')[0];
                const xpEarned = minutes * 20;
                const coinsEarned = minutes * 10;

                try {
                    await User.findOneAndUpdate(
                        { userId, guildId },
                        { 
                            $inc: { 
                                voiceTime: minutes,
                                xp: xpEarned,
                                coins: coinsEarned
                            } 
                        },
                        { upsert: true }
                    );

                    await Quest.findOneAndUpdate(
                        { userId, guildId, questType: 'voice', assignedDate: today, completed: false },
                        { $inc: { currentCount: minutes } }
                    );
                } catch (err) {
                    console.error('❌ [voiceStateUpdate Mongo Hatası]:', err);
                }
            }
        }
    }
};