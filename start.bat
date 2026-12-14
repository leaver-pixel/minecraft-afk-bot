@echo off
REM ============================================================
REM  سكريبت بدء التشغيل السريع (Windows)
REM ============================================================
echo ============================================
echo   تشغيل بوت ماين كرافت 24/7
echo ============================================

REM التحقق من تثبيت Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [X] Node.js غير مثبت. ثبته من https://nodejs.org
    pause
    exit /b 1
)

REM التحقق من تثبيت PM2
where pm2 >nul 2>nul
if %errorlevel% neq 0 (
    echo [+] جارٍ تثبيت PM2...
    call npm install -g pm2
)

REM تثبيت الاعتمادات
if not exist "node_modules" (
    echo [+] جارٍ تثبيت الاعتمادات...
    call npm install
)

REM إنشاء مجلد السجلات
if not exist "logs" mkdir logs

REM تشغيل البوت بـ PM2
echo [*] تشغيل البوت بـ PM2...
call pm2 start ecosystem.config.js
call pm2 save

echo.
echo ============================================
echo  [OK] البوت يعمل الآن!
echo.
echo أوامر مفيدة:
echo   pm2 logs minecraft-afk-bot   - عرض السجلات
echo   pm2 status                   - حالة البوت
echo   pm2 restart minecraft-afk-bot- إعادة التشغيل
echo   pm2 stop minecraft-afk-bot   - إيقاف البوت
echo ============================================
pause
