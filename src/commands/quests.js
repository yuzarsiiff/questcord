const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { Quest, RoleQuestTemplate, User } = require('../database/db');
const { currency } = require('../config');

const FALLBACK_QUESTS = [
    { questType: 'messages', title: '💬 Sohbet Zamanı', description: 'Sunucuda 20 mesaj gönder', targetCount: 20, rewardCoins: 150, rewardXp: 50 },
    { questType: 'games', title: '🎲 Şansını Dene', description: '5 kez mini oyun oyna (Blackjack, Slots, Coinflip)', targetCount: 5, rewardCoins: 250, rewardXp: 100 }
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('quest')
        .setDescription('Rollerinize özel günlük görevlerinizi görüntüler ve ödülleri toplar.'),

    async execute(interaction) {
        await interaction.deferReply().catch(() => {});

        const { user, guild, guildId } = interaction;
        const sym = currency?.symbol || 'QC';
        const today = new Date().toISOString().split('T')[0];

        try {
            const member = await guild.members.fetch(user.id);
            const userRoleIds = member.roles.cache.map(r => r.id);
            userRoleIds.push('everyone');

            // Kullanıcının rollerine uygun tüm şablonları çek
            let templates = await RoleQuestTemplate.find({
                guildId,
                roleId: { $in: userRoleIds }
            });

            if (templates.length === 0) {
                templates = FALLBACK_QUESTS.map(f => ({ ...f, roleId: 'everyone' }));
            }

            // Kullanıcının bugünkü atanmış görevlerini çek
            let userQuests = await Quest.find({ userId: user.id, guildId, assignedDate: today });

            // Eksik olan görevleri güvenli şekilde ekle
            for (const t of templates) {
                const alreadyAssigned = userQuests.some(q => q.title === t.title);
                if (!alreadyAssigned) {
                    try {
                        const newQ = await Quest.create({
                            userId: user.id,
                            guildId,
                            roleId: t.roleId,
                            assignedDate: today,
                            questType: t.questType,
                            title: t.title || 'Günlük Görev',
                            description: t.description || 'Görevi tamamla',
                            targetCount: Number(t.targetCount) || 10,
                            currentCount: 0,
                            rewardCoins: Number(t.rewardCoins) || 100,
                            rewardXp: Number(t.rewardXp) || 50,
                            completed: false
                        });
                        userQuests.push(newQ);
                    } catch (e) {
                        // Eğer çift kayıt gelirse hatayı yoksay
                        if (e.code !== 11000) console.error('Quest ekleme hatası:', e);
                    }
                }
            }

            // Listeyi yeniden oku (tüm görevlerin geldiğinden emin ol)
            userQuests = await Quest.find({ userId: user.id, guildId, assignedDate: today });

            let userDoc = await User.findOne({ userId: user.id, guildId });
            if (!userDoc) {
                userDoc = await User.create({ userId: user.id, guildId, username: user.username, coins: 0, xp: 0 });
            }

            let completedCount = 0;
            let earnedCoins = 0;
            let earnedXp = 0;

            for (const q of userQuests) {
                const current = Number(q.currentCount) || 0;
                if (!q.completed && current >= q.targetCount) {
                    q.completed = true;
                    await q.save();

                    userDoc.coins = (Number(userDoc.coins) || 0) + (Number(q.rewardCoins) || 0);
                    userDoc.xp = (Number(userDoc.xp) || 0) + (Number(q.rewardXp) || 0);

                    completedCount++;
                    earnedCoins += q.rewardCoins;
                    earnedXp += q.rewardXp;
                }
            }

            if (completedCount > 0) {
                await userDoc.save();
            }

            const embed = new EmbedBuilder()
                .setColor(0x5865F2)
                .setAuthor({ name: `${user.username} - Günlük Rol Görevleri`, iconURL: user.displayAvatarURL({ size: 128 }) })
                .setDescription(`Tamamlanan görevlerin ödülleri otomatik olarak bakiyenize eklenir.\n──────────────────────────────`)
                .setTimestamp();

            userQuests.forEach(q => {
                const titleText = q.title || 'Görev';
                const descText = q.description || 'Açıklama belirtilmedi';
                const current = Math.min(q.targetCount, Number(q.currentCount) || 0);
                const isDone = q.completed || current >= q.targetCount;
                const statusTag = isDone ? '✅ [TAMAMLANDI]' : `⏳ (${current}/${q.targetCount})`;

                const filled = Math.min(10, Math.floor((current / q.targetCount) * 10));
                const empty = 10 - filled;
                const bar = `\`[${'■'.repeat(filled)}${'□'.repeat(empty)}]\``;

                const roleBadge = q.roleId && q.roleId !== 'everyone' ? ` 🎭 <@&${q.roleId}>` : '';

                embed.addFields({
                    name: `${titleText} — ${statusTag}${roleBadge}`,
                    value: `📝 ${descText}\n${bar} **${Math.floor((current / q.targetCount) * 100)}%**\n🎁 **Ödül:** +${q.rewardCoins} ${sym} | +${q.rewardXp} XP`,
                    inline: false
                });
            });

            if (completedCount > 0) {
                embed.setFooter({ text: `🎉 ${completedCount} görev tamamlandı! (+${earnedCoins} ${sym}, +${earnedXp} XP eklendi)` });
            }

            await interaction.editReply({ embeds: [embed] });

        } catch (error) {
            console.error('❌ [Quests Hatası]:', error);
            await interaction.editReply({ content: '❌ Görevler yüklenirken bir hata oluştu.' }).catch(() => {});
        }
    }
};