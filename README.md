# لعبة التداول (Trading Game)

تطبيق تداول وتحديات شموع يابانية احترافي باللغة العربية بالكامل (**RTL**) وتصميم داكن عصري (**Dark Mode**)، مبني كتطبيق ويب تقدمي (**PWA**) وقابل للتحويل المباشر إلى تطبيق **Android APK** عبر **Capacitor**.

## التقنيات المستخدمة
- **React 18 + TypeScript (Strict Mode)**
- **Vite 6 + Tailwind CSS v4**
- **TradingView Lightweight Charts v4 + TradingView Live Embed Widget**
- **vite-plugin-pwa (Workbox Service Worker + Web App Manifest)**
- **Capacitor 7 (`@capacitor/core`, `@capacitor/cli`, `@capacitor/android`)**

## المزايا المنجزة (المرحلتان 1 و 2)
1. **واجهة عربية RTL متجاوبة (Mobile-First)**:
   - شريط تنقل سفلي مريح للهواتف (التداول · الألغاز · الأخبار · السجل · الإعدادات) مع دعم `safe-area-inset`.
   - قائمة جانبية أنيقة على الحاسوب مع شارت تفاعلي واسع.
2. **تغطية أسواق شاملة (`TradePage` + `priceFeed.ts`)**:
   - **أشهر 20 عملة مشفرة** ببث حي عبر **Binance WebSocket** (دون مفتاح API).
   - **الذهب (XAU/USD) والفضة (XAG/USD) و7 أزواج فوركس رئيسية** عبر مفتاح API مجاني (**Twelve Data** أو **Finnhub**) يُضبط من صفحة الإعدادات.
   - **زر تبديل سريع** لتضمين **TradingView Live Widget** كخيار احتياطي مضمون للذهب والفوركس والكريبتو.
3. **محرك الإشارات التعليمية (`signalEngine.ts` + `SignalDetailModal.tsx`)**:
   - **التحليل الكلاسيكي**: دعوم ومقاومات، `RSI(14)`، وتقاطعات `MACD(12, 26, 9)`.
   - **مدارس SMC و ICT**: سحب السيولة (`Liquidity Sweeps`)، كتل الأوامر (`Order Blocks`)، فجوات القيمة العادلة (`FVG`)، ومستويات فيبوناتشي (`0.618 / 0.705 / 0.786`).
   - **العرض والطلب وموجات إليوت**: مناطق `DBR` / `RBD` والموجات الدافعة والتصحيحية.
   - علامات شراء/بيع تفاعلية على الشارت وقائمة شرائح سريعة تفتح بطاقة تعليمية تشرح **لماذا ظهرت الإشارة** والشروط الفنية والسياق الأساسي.
4. **المفكرة الاقتصادية والأخبار (`NewsPage`) — تعمل دون إنترنت**:
   - أخبار قادمة وسابقة مؤثرة على الذهب والفوركس والكريبتو (FOMC، CPI، NFP، PPI، ECB، Bitcoin ETF، وغيرها).
   - عرض **السابقة (Previous)**، **المتوقعة (Forecast)**، و**الفعلية (Actual)** مع مؤشرات بصرية للأثر على كل أصل وتفسير تعليمي واضح.
5. **ألغاز الشموع اليابانية (`PuzzlesPage`) والسجل والإحصائيات (`HistoryPage`)**:
   - 8 ألغاز تعمل دون إنترنت بالكامل مع كشف تدريجي للشموع ونظام نقاط خبرة `XP` وتصدير `JSON`.
6. **الاستقرار وإعادة الاتصال التلقائي**:
   - `ErrorBoundary` عام ومستقل لكل شاشة ولكل شارت لمنع التوقف أو الانهيار.
   - إعادة اتصال تلقائية متدرجة (**Exponential Backoff + Jitter**) وتحويل فوري للمحاكاة المحلية عند انقطاع الإنترنت.

## التشغيل والبناء
```bash
npm install
npm run dev        # التشغيل للتطوير المحلي
npm run typecheck  # فحص TypeScript Strict Mode
npm run build      # بناء نسخة الإنتاج مع PWA Service Worker
```

راجع ملف [CAPACITOR_BUILD.md](./CAPACITOR_BUILD.md) لخطوات استخراج ملف Android APK.
