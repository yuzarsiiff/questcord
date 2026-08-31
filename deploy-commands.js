const { REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const commands = [];
const commandsPath = path.join(__dirname, 'src/commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    if ('data' in command && 'execute' in command) {
        commands.push(command.data.toJSON());
    }
}

const rest = new REST().setToken(process.env.DISCORD_TOKEN);

(async () => {
    try {
        console.log(`⏳ ${commands.length} adet Slash komutu Discord sunucunuza yükleniyor...`);

        // ÖNCE: Mevcut tüm komutları temizle (eski global komutlar dahil)
        console.log('🗑️ Eski komutlar temizleniyor...');
        const existingGuildCommands = await rest.get(
            Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID)
        );
        
        for (const cmd of existingGuildCommands) {
            await rest.delete(
                Routes.applicationGuildCommand(process.env.CLIENT_ID, process.env.GUILD_ID, cmd.id)
            );
        }
        console.log(`✅ ${existingGuildCommands.length} eski guild komutu silindi.`);

        // Global komutları da temizle (varsa)
        try {
            const existingGlobalCommands = await rest.get(
                Routes.applicationCommands(process.env.CLIENT_ID)
            );
            
            for (const cmd of existingGlobalCommands) {
                await rest.delete(
                    Routes.applicationCommand(process.env.CLIENT_ID, cmd.id)
                );
            }
            console.log(`✅ ${existingGlobalCommands.length} eski global komut silindi.`);
        } catch (err) {
            console.log('ℹ️ Global komut bulunamadı veya temizlenemedi.');
        }

        // ŞİMDİ: Yeni komutları sadece guild'e kaydet
        await rest.put(
            Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
            { body: commands }
        );

        console.log('✅ Tüm komutlar başarıyla kaydedildi ve Discord ile eşitlendi!');
    } catch (error) {
        console.error('❌ Deploy hatası:', error);
    }
})();