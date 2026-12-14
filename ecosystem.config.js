/**
 * ============================================================
 *  PM2 Ecosystem Configuration
 *  إعداد PM2 لضمان عمل البوت 24/7 بدون توقف
 *  - إعادة تشغيل تلقائية عند الانهيار
 *  - مراقبة مستمرة
 *  - تشغيل عند إقلاع النظام
 * ============================================================
 */

module.exports = {
  apps: [
    {
      name: 'minecraft-afk-bot',
      script: './bot.js',
      cwd: __dirname,
      instances: 1,
      autorestart: true,           // إعادة التشغيل تلقائياً عند التوقف
      watch: false,                 // عدم إعادة التشغيل عند تغير الملفات
      max_memory_restart: '300M',   // إعادة التشغيل إذا تجاوز الذاكرة 300MB
      exp_backoff_restart_delay: 1000, // تأخير تصاعدي بين إعادات التشغيل
      max_restarts: 9999,           // أقصى عدد لإعادات التشغيل (عالي جداً)
      min_uptime: '10s',            // أقل مدة تشغيل تعتبر "ناجحة"
      env: {
        NODE_ENV: 'production',
        MC_HOST: 'cheatcore.mcsh.gg',
        MC_PORT: '25565',
        MC_VERSION: '1.21.1',
        MC_AUTH: 'offline',
        MOVEMENT_ENABLED: 'true',
        MOVEMENT_INTERVAL: '15000',
        PING_VARIATION_ENABLED: 'true',
        PING_MIN: '40',
        PING_MAX: '180',
        RECONNECT_DELAY: '5000',
        MAX_RECONNECT_DELAY: '60000'
      },
      // إعداد السجلات
      out_file: './logs/out.log',
      error_file: './logs/error.log',
      log_file: './logs/combined.log',
      merge_logs: true,
      time: true,
      // إعادة التشغيل عند تعليق الحدث (event loop)
      kill_timeout: '5000',
      listen_timeout: '10000'
    }
  ]
};
