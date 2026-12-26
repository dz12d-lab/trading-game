# دليل تحويل "لعبة التداول" إلى Android APK ونشر PWA تلقائياً

هذا المشروع مُهيّأ بالكامل للبناء التلقائي عبر **GitHub Actions** أو محلياً دون أي تعديل في كود React/TypeScript.

## الطريقة الأولى (موصى بها): بناء APK ونشر PWA تلقائياً على GitHub
1. ارفع المشروع إلى مستودع GitHub على فرع `main`.
2. **لتحميل ملف Android APK**:
   - افتح تبويب **Actions** في المستودع.
   - سيعمل workflow باسم **`Build Android APK`** تلقائياً عند كل `push` (ويمكن تشغيله يدوياً عبر `Run workflow`).
   - بعد اكتمال البناء، حمّل الـ Artifact باسم **`trading-game-debug-apk`** (`trading-game-debug.apk`) وثبّته مباشرة على هاتفك.
3. **لنشر نسخة الويب PWA مجاناً على GitHub Pages**:
   - من إعدادات المستودع: **Settings → Pages → Source: GitHub Actions**.
   - سيعمل workflow باسم **`Deploy PWA to GitHub Pages`** تلقائياً عند كل `push` ويُظهر رابط التطبيق المباشر.

## الطريقة الثانية: البناء المحلي عبر Android Studio
1. تثبيت الاعتمادات:
   ```bash
   npm install
   ```
2. إضافة منصة Android ومزامنة ملفات البناء:
   ```bash
   npm run cap:android
   ```
3. عند إجراء أي تعديل مستقبلي:
   ```bash
   npm run cap:sync
   ```
4. فتح المشروع في Android Studio:
   ```bash
   npm run cap:open
   ```
   ثم: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

## توافق المسارات (`base: './'`)
- يستخدم `vite.config.ts` المسار النسبي `base: './'` وكذلك `manifest.start_url: './'` و`manifest.scope: './'` وجميع روابط الأيقونات `./icons/...` مما يضمن العمل المتطابق على **GitHub Pages** وداخل **Capacitor Android WebView**.
