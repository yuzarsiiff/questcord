const { GuildConfig } = require('../database/db');
const nowpayments = require('nowpayments-api');

module.exports = (client) => {
  // Her 5 dakikada bir premium durumu kontrol et
  setInterval(async () => {
    try {
      const guildConfigs = await GuildConfig.find({ isPremium: true });
      const now = new Date();

      for (const config of guildConfigs) {
        if (config.premiumExpiresAt && new Date(config.premiumExpiresAt) < now) {
          // Premium süresi dolmuş
          console.log(`⏰ [Premium] ${config.guildId} sunucusu için premium süresi doldu.`);
          
          config.isPremium = false;
          config.premiumTier = 'free';
          config.premiumPerks = { xpMultiplier: 1.0, coinMultiplier: 1.0 };
          await config.save();

          // Sunucudaki premium kullanıcılara bildirim gönder
          const guild = client.guilds.cache.get(config.guildId);
          if (guild) {
            const logChannelId = config.logChannelId;
            if (logChannelId) {
              const logChannel = guild.channels.cache.get(logChannelId);
              if (logChannel) {
                await logChannel.send('⚠️ Premium aboneliğiniz doldu. Yeniden abonelik için /premium plan komutunu kullanın.');
              }
            }
          }
        }
      }
    } catch (err) {
      console.error('[PremiumChecker Error]:', err);
    }
  }, 300000); // 5 dakika
};