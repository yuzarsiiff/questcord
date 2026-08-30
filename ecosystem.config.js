module.exports = {
  apps: [
    {
      name: 'questcord-bot',
      script: 'index.js',
      instances: 2,
      exec_mode: 'cluster',
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        DISCORD_TOKEN: process.env.DISCORD_TOKEN,
        NOWPAYMENTS_API_KEY: process.env.NOWPAYMENTS_API_KEY,
        MONGO_URI: process.env.MONGO_URI,
        LOG_LEVEL: 'info',
        NODE_ENV: 'production'
      },
      error_file: './logs/bot-error.log',
      out_file: './logs/bot-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true
    }
  ]
};
