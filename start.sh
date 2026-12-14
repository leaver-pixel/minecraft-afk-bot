#!/bin/bash
# ============================================================
#  سكريبت بدء التشغيل السريع (Linux/macOS)
# ============================================================
set -e

echo "╔══════════════════════════════════════════╗"
echo "║   تشغيل بوت ماين كرافت 24/7             ║"
echo "╚══════════════════════════════════════════╝"

# التحقق من تثبيت Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js غير مثبت. ثبته من https://nodejs.org"
    exit 1
fi

# التحقق من تثبيت PM2
if ! command -v pm2 &> /dev/null; then
    echo "📦 جارٍ تثبيت PM2..."
    npm install -g pm2
fi

# تثبيت الاعتمادات
if [ ! -d "node_modules" ]; then
    echo "📦 جارٍ تثبيت الاعتمادات..."
    npm install
fi

# إنشاء مجلد السجلات
mkdir -p logs

# تشغيل البوت بـ PM2
echo "🚀 تشغيل البوت بـ PM2..."
pm2 start ecosystem.config.js
pm2 save

# إعداد PM2 ليعمل عند إقلاع النظام
echo ""
echo "هل تريد إعداد PM2 ليعمل تلقائياً عند إقلاع النظام؟ (y/n)"
read -r response
if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
    pm2 startup
    pm2 save
    echo "✅ تم الإعداد! البوت سيعمل 24/7 حتى بعد إعادة تشغيل الخادم."
else
    echo "⚠️  يمكنك تشغيل الأمر 'pm2 startup' لاحقاً يدوياً."
fi

echo ""
echo "════════════════════════════════════════════"
echo "✅ البوت يعمل الآن!"
echo ""
echo "أوامر مفيدة:"
echo "  pm2 logs minecraft-afk-bot   - عرض السجلات"
echo "  pm2 status                   - حالة البوت"
echo "  pm2 restart minecraft-afk-bot- إعادة التشغيل"
echo "  pm2 stop minecraft-afk-bot   - إيقاف البوت"
echo "════════════════════════════════════════════"
