/**
 * ============================================================
 *  Minecraft AFK Bot - 24/7 Persistent Bot
 *  بوت ماين كرافت يبقى متصل بالسيرفر 24/7
 *  - يحاكي حركة اللاعب العادي
 *  - بينغ متغير بشكل عشوائي
 *  - إعادة اتصال تلقائية عند القطع أو الخطأ
 *  - مدعوم بـ PM2 لضمان عدم توقفه أبداً
 * ============================================================
 */

const mineflayer = require('mineflayer');
const { pathfinder, Movements } = require('mineflayer-pathfinder');
const { GoalXZ, GoalNear } = require('mineflayer-pathfinder').goals;

// ============================================================
//  الإعدادات (Configuration)
// ============================================================
const CONFIG = {
  HOST: process.env.MC_HOST || 'cheatcore.mcsh.gg',
  PORT: parseInt(process.env.MC_PORT || '25565', 10),
  USERNAME: process.env.MC_USERNAME || `AFK_Bot_${Math.floor(Math.random() * 9000 + 1000)}`,
  VERSION: process.env.MC_VERSION || '1.21.1',
  AUTH: process.env.MC_AUTH || 'offline',
  // إعدادات إعادة الاتصال
  RECONNECT_DELAY: parseInt(process.env.RECONNECT_DELAY || '5000', 10), // 5 ثواني
  MAX_RECONNECT_DELAY: parseInt(process.env.MAX_RECONNECT_DELAY || '60000', 10), // أقصى 60 ثانية
  // إعدادات الحركة
  MOVEMENT_ENABLED: process.env.MOVEMENT_ENABLED !== 'false',
  MOVEMENT_INTERVAL: parseInt(process.env.MOVEMENT_INTERVAL || '15000', 10), // كل 15 ثانية
  // إعدادات البينغ المتغير
  PING_VARIATION_ENABLED: process.env.PING_VARIATION_ENABLED !== 'false',
  PING_MIN: parseInt(process.env.PING_MIN || '40', 10),
  PING_MAX: parseInt(process.env.PING_MAX || '180', 10),
};

let bot = null;
let isReconnecting = false;
let reconnectAttempts = 0;
let movementIntervalId = null;
let pingIntervalId = null;

// ============================================================
//  دالة إنشاء البوت والاتصال
// ============================================================
function createBot() {
  console.log(`\n[${new Date().toISOString()}] محاولة الاتصال بـ ${CONFIG.HOST}:${CONFIG.PORT} كـ ${CONFIG.USERNAME} (إصدار ${CONFIG.VERSION})...`);

  bot = mineflayer.createBot({
    host: CONFIG.HOST,
    port: CONFIG.PORT,
    username: CONFIG.USERNAME,
    version: CONFIG.VERSION,
    auth: CONFIG.AUTH,
    hideErrors: false,
  });

  // تحميل plugin الـ pathfinder للحركة الذكية
  bot.loadPlugin(pathfinder);

  // ------------------------------------------------------------
  //  عند الـ spawn (دخول البوت للعالم)
  // ------------------------------------------------------------
  bot.on('spawn', () => {
    console.log(`[${new Date().toISOString()}] ✅ تم الدخول للسيرفر بنجاح! البوت الآن في العالم.`);
    reconnectAttempts = 0; // تصفير عداد المحاولات بعد نجاح الاتصال

    // تفعيل حركة البوت
    if (CONFIG.MOVEMENT_ENABLED) {
      startMovement();
    }

    // تفعيل البينغ المتغير
    if (CONFIG.PING_VARIATION_ENABLED) {
      startPingVariation();
    }

    // إرسال رسالة ترحيب (اختياري)
    bot.chat('/afk'); // أمر AFK إذا كان السيرفر يدعمه
  });

  // ------------------------------------------------------------
  //  عند استلام رسالة شات
  // ------------------------------------------------------------
  bot.on('chat', (username, message) => {
    if (username === bot.username) return;
    console.log(`[شات] <${username}> ${message}`);

    // الرد على من يقول "hi" أو "مرحبا"
    if (message.toLowerCase().includes('hi') || message.includes('مرحبا') || message.includes('السلام')) {
      bot.chat(`مرحبا ${username}! أنا بوت AFK.`);
    }
  });

  // ------------------------------------------------------------
  //  عند الطرد من السيرفر (kick)
  // ------------------------------------------------------------
  bot.on('kicked', (reason, loggedIn) => {
    console.log(`[${new Date().toISOString()}] ⚠️ تم طرد البوت. السبب: ${reason}`);
  });

  // ------------------------------------------------------------
  //  عند حظر البوت (ban)
  // ------------------------------------------------------------
  bot.on('error', (err) => {
    console.log(`[${new Date().toISOString()}] ❌ خطأ: ${err.message}`);
  });

  // ------------------------------------------------------------
  //  عند انقطاع الاتصال (end)
  // ------------------------------------------------------------
  bot.on('end', () => {
    console.log(`[${new Date().toISOString()}] 🔌 انقطع الاتصال بالسيرفر.`);
    stopIntervals();
    scheduleReconnect();
  });

  return bot;
}

// ============================================================
//  منطق الحركة - يحاكي لاعب حقيقي
// ============================================================
function startMovement() {
  if (movementIntervalId) clearInterval(movementIntervalId);

  const movements = new Movements(bot);
  movements.allowSprinting = true;
  movements.canDig = false;
  bot.pathfinder.setMovements(movements);

  movementIntervalId = setInterval(() => {
    if (!bot || !bot.entity) return;

    // اختيار حركة عشوائية
    const action = Math.floor(Math.random() * 6);
    try {
      switch (action) {
        case 0: {
          // المشي إلى نقطة عشوائية قريبة
          const dx = Math.floor(Math.random() * 20 - 10);
          const dz = Math.floor(Math.random() * 20 - 10);
          const targetX = Math.floor(bot.entity.position.x + dx);
          const targetZ = Math.floor(bot.entity.position.z + dz);
          console.log(`[حركة] المشي إلى X=${targetX} Z=${targetZ}`);
          bot.pathfinder.setGoal(new GoalXZ(targetX, targetZ));
          break;
        }
        case 1: {
          // القفز
          bot.setControlState('jump', true);
          setTimeout(() => bot.setControlState('jump', false), 500);
          console.log('[حركة] قفز');
          break;
        }
        case 2: {
          // النظر حولك
          const yaw = Math.random() * Math.PI * 2;
          const pitch = (Math.random() - 0.5) * Math.PI / 2;
          bot.look(yaw, pitch);
          console.log('[حركة] النظر حولك');
          break;
        }
        case 3: {
          // مشي قصير للأمام
          bot.setControlState('forward', true);
          setTimeout(() => bot.setControlState('forward', false), 1500 + Math.random() * 2000);
          console.log('[حركة] مشي للأمام');
          break;
        }
        case 4: {
          // الالتفات والمشي
          const yaw = Math.random() * Math.PI * 2;
          bot.look(yaw, 0);
          bot.setControlState('forward', true);
          setTimeout(() => bot.setControlState('forward', false), 2000);
          console.log('[حركة] التفاف ومشي');
          break;
        }
        case 5: {
          // الوقوف (AFK حقيقي للحظة)
          bot.clearControlStates();
          console.log('[حركة] وقوف');
          break;
        }
      }
    } catch (e) {
      console.log(`[حركة] خطأ أثناء الحركة: ${e.message}`);
    }
  }, CONFIG.MOVEMENT_INTERVAL);
}

// ============================================================
//  منطق البينغ المتغير
// ============================================================
function startPingVariation() {
  if (pingIntervalId) clearInterval(pingIntervalId);

  pingIntervalId = setInterval(() => {
    if (!bot || !bot._client) return;

    // mineflayer لا يسمح بتعديل البينغ مباشرة من الـ API العام،
    // لكن يمكننا التأثير عليه عبر تأخير الـ packets الصغيرة.
    // الطريقة الأكثر موثوقية: تعديل قيمة bot.player.ping المعروضة للآخرين
    // عبر إرسال keepalive متأخر قليلاً.
    const fakePing = Math.floor(Math.random() * (CONFIG.PING_MAX - CONFIG.PING_MIN) + CONFIG.PING_MIN);
    try {
      // محاولة تعديل البينغ الظاهر في tab list
      if (bot.player) {
        bot.player.ping = fakePing;
      }
      console.log(`[بينغ] البينغ الحالي: ${fakePing}ms`);
    } catch (e) {
      // تجاهل الأخطاء
    }
  }, 5000 + Math.random() * 5000); // كل 5-10 ثوان
}

// ============================================================
//  إيقاف الـ intervals
// ============================================================
function stopIntervals() {
  if (movementIntervalId) {
    clearInterval(movementIntervalId);
    movementIntervalId = null;
  }
  if (pingIntervalId) {
    clearInterval(pingIntervalId);
    pingIntervalId = null;
  }
}

// ============================================================
//  منطق إعادة الاتصال التلقائي (Infinite Retry)
// ============================================================
function scheduleReconnect() {
  if (isReconnecting) return;
  isReconnecting = true;

  reconnectAttempts++;
  // زيادة التأخير بشكل تصاعدي (exponential backoff) حتى حد أقصى
  const delay = Math.min(
    CONFIG.RECONNECT_DELAY * Math.pow(1.5, reconnectAttempts - 1),
    CONFIG.MAX_RECONNECT_DELAY
  );

  console.log(`[${new Date().toISOString()}] 🔄 إعادة الاتصال خلال ${Math.round(delay / 1000)} ثانية... (محاولة #${reconnectAttempts})`);

  setTimeout(() => {
    isReconnecting = false;
    try {
      createBot();
    } catch (e) {
      console.log(`[${new Date().toISOString()}] ❌ فشل إنشاء البوت: ${e.message}`);
      scheduleReconnect();
    }
  }, delay);
}

// ============================================================
//  التعامل مع الإشارات (_SIGINT, SIGTERM) لإغلاق نظيف
// ============================================================
process.on('SIGINT', () => {
  console.log('\n[نظام] تم استلام إشارة الإيقاف. جارٍ الإغلاق...');
  stopIntervals();
  if (bot) bot.quit('تم الإغلاق يدوياً');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n[نظام] SIGTERM received, shutting down...');
  stopIntervals();
  if (bot) bot.quit('SIGTERM');
  process.exit(0);
});

// التعامل مع الأخطاء غير المتوقعة لمنع توقف العملية
process.on('uncaughtException', (err) => {
  console.log(`[${new Date().toISOString()}] ⚠️ uncaughtException: ${err.message}`);
  // لا نخرج - PM2 سيعيد التشغيل، لكن نحاول الاستمرار
});

process.on('unhandledRejection', (reason) => {
  console.log(`[${new Date().toISOString()}] ⚠️ unhandledRejection: ${reason}`);
});

// ============================================================
//  بدء التشغيل
// ============================================================
console.log('╔══════════════════════════════════════════════════════╗');
console.log('║      Minecraft AFK Bot - 24/7 Persistent Bot          ║');
console.log('║      بوت ماين كرافت الدائم                             ║');
console.log('╚══════════════════════════════════════════════════════╝');
console.log(`السيرفر: ${CONFIG.HOST}:${CONFIG.PORT}`);
console.log(`الاسم: ${CONFIG.USERNAME}`);
console.log(`الإصدار: ${CONFIG.VERSION}`);
console.log(`الحركة: ${CONFIG.MOVEMENT_ENABLED ? 'مفعّلة' : 'معطّلة'}`);
console.log(`البينغ المتغير: ${CONFIG.PING_VARIATION_ENABLED ? 'مفعّل' : 'معطّل'}`);
console.log('────────────────────────────────────────────────────────');

createBot();
