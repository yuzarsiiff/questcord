const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { GuildConfig } = require('../database/db');

const AVAILABLE_PERKS = [
  { id: 'xpMultiplier', label: '🟢 XP Çarpanı (Örn: 2x)', description: 'Premium üyelerin aldığı XP\'yi katlayın', type: 'number' },
  { id: 'coinMultiplier', label: '💰 Coin Çarpanı (Örn: 2x)', description: 'Premium üyelerin kazandığı QC\'yi katlayın', type: 'number' },
  { id: 'dailyBonusCoins', label: '🎁 Günlük Bonus Coin', description: 'Premium üyelere ekstra günlük coin verin', type: 'number' },
  { id: 'customRoleReward', label: '🎭 Özel Rol Ödülü', description: 'Premium abonelikle bir rol verin (Rol ID)', type: 'role' },
  { id: 'extraQuestSlots', label: '📋 Ekstra Görev Slotu', description: 'Premium üyeler daha fazla görev alabilir', type: 'number' }
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('selectperk')
    .setDescription('Premium üyelere ne özellik vereceğinizi seçin (Yönetici)')
    .addSubcommand(cmd => cmd.setName('list').setDescription('Mevcut özellikleri göster'))
    .addSubcommand(cmd => 
      cmd.setName('set')
        .setDescription('Bir özelliği ayarla')
        .addStringOption(opt => opt.setName('özellik').setDescription('Ayarlanacak özellik').setRequired(true).addChoices(...AVAILABLE_PERKS.map(p => ({ name: p.label, value: p.id }))))
        .addStringOption(opt => opt.setName('değer').setDescription('Değer (örn: 2, rol_id)').setRequired(true))
    ),
  
  async execute(interaction) {
    const { guildId, member } = interaction;
    
    if (!member.permissions.has('ManageGuild')) {
      return interaction.reply({ content: '❌ Bu komutu yalnızca sunucu yöneticileri kullanabilir.', flags: 64 });
    }

    const sub = interaction.options.getSubcommand();

    if (sub === 'list') {
      const config = await GuildConfig.findOne({ guildId });
      if (!config) {
        return interaction.reply({ content: '⚙️ Sunucu yapılandırılması henüz yapılmadı. Lütfen `/setup` ile başlayın.', flags: 64 });
      }

      const perks = config.premiumPerks || {};
      const fields = AVAILABLE_PERKS.map(p => {
        const val = perks[p.id];
        let display = '⚪ Henüz ayarlanmadı';
        if (p.type === 'role' && val) display = `<@&${val}>`;
        else if (val !== undefined && val !== null) display = `\`${val}\``;
        return { name: p.label, value: display, inline: true };
      });

      const embed = new EmbedBuilder()
        .setColor(0x5865F2)
        .setTitle('🎁 Premium Özellik Seçimi')
        .setDescription('Sunucunuzda premium üyelere hangi ödülleri vereceğinizi ayarlayın.')
        .addFields(fields)
        .setFooter({ text: 'Bu özellikler sadece premium abonelik alan kullanıcılara verilir.' })
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }

    if (sub === 'set') {
      const perkId = interaction.options.getString('özellik');
      const rawValue = interaction.options.getString('değer');
      const perk = AVAILABLE_PERKS.find(p => p.id === perkId);
      
      let value;
      if (perk.type === 'role') {
        if (!rawValue.startsWith('<@&') || !rawValue.endsWith('>')) {
          return interaction.reply({ content: '❌ Lütfen geçerli bir rol mentioni verin (örn: <@&1234567890>)', flags: 64 });
        }
        value = rawValue.replace(/[<@&>]/g, '');
      } else {
        value = parseFloat(rawValue);
        if (isNaN(value) || value < 0) {
          return interaction.reply({ content: '❌ Lütfen geçerli bir sayısal değer girin.', flags: 64 });
        }
      }

      const config = await GuildConfig.findOneAndUpdate(
        { guildId },
        { $set: { [`premiumPerks.${perkId}`]: value } },
        { upsert: true, new: true }
      );

      const embed = new EmbedBuilder()
        .setColor(0x5865F2)
        .setTitle('✅ Özellik Başarıyla Ayarlandı!')
        .setDescription(`${perk.label}: \`${value}\` olarak ayarlandı.`)
        .setFooter({ text: 'Premium üyeler bu özelliği otomatik olarak alacaktır.' })
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }
  }
};