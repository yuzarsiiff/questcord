const { MessageFlags } = require('discord.js');

module.exports = {
    name: 'interactionCreate',
    async execute(interaction, client) {
        if (!interaction.isChatInputCommand()) return;

        const command = client.commands.get(interaction.commandName);

        if (!command) {
            console.error(`❌ [Hata] ${interaction.commandName} adında bir komut bulunamadı.`);
            return;
        }

        try {
            await command.execute(interaction);
        } catch (error) {
            console.error(`❌ [Komut Hatası - ${interaction.commandName}]:`, error);

            const errorMessage = { content: '❌ Bu komut çalıştırılırken beklenmeyen bir hata oluştu!', flags: MessageFlags.Ephemeral };

            if (interaction.deferred || interaction.replied) {
                await interaction.followUp(errorMessage).catch(() => {});
            } else {
                await interaction.reply(errorMessage).catch(() => {});
            }
        }
    }
};