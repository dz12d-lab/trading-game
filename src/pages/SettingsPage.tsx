import { useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react';
import type {
  AppSettings,
  ForexApiProvider,
  PriceFeedSnapshot,
} from '../types/trading';
import { ConnectionBadge } from '../components/ConnectionBadge';

interface SettingsPageProps {
  settings: AppSettings;
  snapshot: PriceFeedSnapshot;
  isOffline: boolean;
  canInstallPwa: boolean;
  isStandalone: boolean;
  swReady: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onReconnect: () => void;
  onInstallPwa: () => void;
  onResetAccount: () => void;
}

export function SettingsPage({
  settings,
  snapshot,
  isOffline,
  canInstallPwa,
  isStandalone,
  swReady,
  onUpdateSettings,
  onReconnect,
  onInstallPwa,
  onResetAccount,
}: SettingsPageProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [keyDraft, setKeyDraft] = useState(settings.forexApiKey);
  const [keySaved, setKeySaved] = useState(false);

  const handleSaveKey = () => {
    onUpdateSettings({ forexApiKey: keyDraft.trim() });
    setKeySaved(true);
    window.setTimeout(() => setKeySaved(false), 2500);
  };

  const handleProviderChange = (provider: ForexApiProvider) => {
    onUpdateSettings({ forexProvider: provider });
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-3.5 py-4 sm:px-5">
      <div>
        <h2 className="text-base font-bold text-slate-100">الإعدادات وحالة النظام</h2>
        <p className="text-xs text-slate-400">
          إدارة مصادر الأسعار الحية (كريبتو / ذهب / فوركس)، جاهزية PWA، والتغليف لنظام Android
        </p>
      </div>

      {/* Live Price Feed & Auto-Reconnect */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0F1623] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Wifi className="h-5 w-5 text-emerald-400" />
            <h3 className="text-sm font-bold text-slate-100">
              مصدر الأسعار وإعادة الاتصال التلقائي
            </h3>
          </div>
          <ConnectionBadge
            status={snapshot.status}
            reconnectAttempt={snapshot.reconnectAttempt}
            onReconnect={onReconnect}
          />
        </div>

        <p className="mt-2 text-xs leading-relaxed text-slate-400">
          تدعم العملات المشفرة العشرون البث المباشر عبر Binance WebSocket بدون مفتاح، مع إعادة اتصال متدرجة تلقائياً والتحويل الفوري للمحاكاة المحلية عند الانقطاع.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onUpdateSettings({ feedMode: 'auto' })}
            className={`flex items-start gap-3 rounded-xl border p-3.5 text-right transition ${
              settings.feedMode === 'auto'
                ? 'border-emerald-500/40 bg-emerald-500/10'
                : 'border-slate-800 bg-[#090D16] hover:border-slate-700'
            }`}
          >
            <Wifi className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <div>
              <p className="text-xs font-bold text-slate-100">
                تلقائي (مباشر + احتياطي ذكي)
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                يتصل ببث Binance / Twelve Data / Finnhub ويعيد الاتصال تلقائياً عند الانقطاع.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ feedMode: 'simulated' })}
            className={`flex items-start gap-3 rounded-xl border p-3.5 text-right transition ${
              settings.feedMode === 'simulated'
                ? 'border-sky-500/40 bg-sky-500/10'
                : 'border-slate-800 bg-[#090D16] hover:border-slate-700'
            }`}
          >
            <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
            <div>
              <p className="text-xs font-bold text-slate-100">محاكاة محلية فقط</p>
              <p className="mt-1 text-[11px] text-slate-400">
                يوفر استهلاك البيانات ويعمل بسرعة كاملة دون أي اعتماد على الشبكة.
              </p>
            </div>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#090D16] px-3.5 py-2.5 text-xs">
          <span className="text-slate-400">
            الشبكة:{' '}
            <strong className={isOffline ? 'text-amber-300' : 'text-emerald-400'}>
              {isOffline ? 'غير متصل' : 'متصل'}
            </strong>
            <span className="mx-2 text-slate-600">·</span>
            المصدر النشط: <span className="text-slate-200">{snapshot.sourceLabelAr}</span>
          </span>
          <button
            type="button"
            onClick={onReconnect}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-[11px] font-semibold text-slate-100 transition hover:bg-slate-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            إعادة الاتصال الآن
          </button>
        </div>
      </section>

      {/* Gold & Forex Free API Key Settings */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0F1623] p-4 sm:p-5">
        <div className="mb-2 flex items-center gap-2.5">
          <KeyRound className="h-5 w-5 text-amber-400" />
          <h3 className="text-sm font-bold text-slate-100">
            مفتاح API المجاني للذهب (XAU/USD) والفوركس
          </h3>
        </div>
        <p className="text-xs leading-relaxed text-slate-400">
          يُحفظ المفتاح محلياً على جهازك فقط. عند عدم إضافة مفتاح، تعمل أزواج الذهب والفوركس بسلاسة عبر المحاكاة المحلية مع إمكانية التبديل الفوري إلى TradingView Live Widget كخيار احتياطي مضمون.
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleProviderChange('twelvedata')}
            className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
              settings.forexProvider === 'twelvedata'
                ? 'border-amber-500/40 bg-amber-500/12 text-amber-300'
                : 'border-slate-800 bg-[#090D16] text-slate-400 hover:text-slate-200'
            }`}
          >
            Twelve Data
          </button>
          <button
            type="button"
            onClick={() => handleProviderChange('finnhub')}
            className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
              settings.forexProvider === 'finnhub'
                ? 'border-amber-500/40 bg-amber-500/12 text-amber-300'
                : 'border-slate-800 bg-[#090D16] text-slate-400 hover:text-slate-200'
            }`}
          >
            Finnhub
          </button>
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <input
              id="forex-api-key-input"
              type={showKey ? 'text' : 'password'}
              value={keyDraft}
              onChange={(e) => setKeyDraft(e.target.value)}
              dir="ltr"
              placeholder={
                settings.forexProvider === 'twelvedata'
                  ? 'أدخل مفتاح Twelve Data API...'
                  : 'أدخل مفتاح Finnhub API...'
              }
              className="num w-full rounded-xl border border-slate-700/80 bg-[#090D16] py-2.5 pr-3 pl-10 text-xs text-slate-100 outline-none focus:border-amber-500"
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              aria-label={showKey ? 'إخفاء المفتاح' : 'إظهار المفتاح'}
              className="absolute top-1/2 left-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-200"
            >
              {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <button
            type="button"
            onClick={handleSaveKey}
            className="shrink-0 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
          >
            حفظ المفتاح
          </button>
        </div>

        {keySaved && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            تم حفظ المفتاح محلياً بنجاح.
          </p>
        )}
      </section>

      {/* Experience Preferences */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0F1623] p-4 sm:p-5">
        <h3 className="mb-3 text-sm font-bold text-slate-100">تفضيلات التجربة</h3>
        <button
          type="button"
          onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
          className="flex w-full items-center justify-between rounded-xl border border-slate-800 bg-[#090D16] px-4 py-3 text-right transition hover:border-slate-700"
        >
          <span className="flex items-center gap-3">
            {settings.soundEnabled ? (
              <Volume2 className="h-4 w-4 text-emerald-400" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" />
            )}
            <span>
              <span className="block text-xs font-semibold text-slate-100">
                المؤثرات الصوتية الخفيفة
              </span>
              <span className="block text-[11px] text-slate-400">
                تنبيهات صوتية هادئة عند تنفيذ الصفقات وحل الألغاز
              </span>
            </span>
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              settings.soundEnabled
                ? 'bg-emerald-500/15 text-emerald-400'
                : 'bg-slate-800 text-slate-400'
            }`}
          >
            {settings.soundEnabled ? 'مفعّل' : 'متوقف'}
          </span>
        </button>
      </section>

      {/* PWA & Capacitor Readiness */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0F1623] p-4 sm:p-5">
        <div className="mb-3 flex items-center gap-2.5">
          <Smartphone className="h-5 w-5 text-sky-400" />
          <h3 className="text-sm font-bold text-slate-100">
            جاهزية PWA و Android APK (Capacitor)
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-xl bg-[#090D16] px-3.5 py-3 text-xs">
            <span className="text-slate-300">التخزين المؤقت (Service Worker)</span>
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {swReady ? 'جاهز دون إنترنت' : 'مُهيّأ للإنتاج'}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-[#090D16] px-3.5 py-3 text-xs">
            <span className="text-slate-300">معرّف تطبيق Android</span>
            <span className="num text-[11px] text-slate-200">com.tradinggame.app</span>
          </div>
        </div>

        {canInstallPwa && !isStandalone && (
          <button
            type="button"
            onClick={onInstallPwa}
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
          >
            <Download className="h-4 w-4" />
            تثبيت التطبيق على هذا الجهاز
          </button>
        )}

        <div className="mt-3 rounded-xl border border-slate-800 bg-[#090D16] p-3.5 text-xs text-slate-300">
          <p className="mb-1.5 flex items-center gap-1.5 font-semibold text-slate-100">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            أوامر التصدير المباشر إلى Android APK عبر Capacitor:
          </p>
          <pre
            dir="ltr"
            className="overflow-x-auto rounded-lg bg-[#05080F] p-2.5 font-mono text-[11px] leading-relaxed text-emerald-300"
          >
            {`npm run cap:android   # إضافة منصة Android ومزامنة dist
npm run cap:sync      # مزامنة التحديثات دون تعديل الكود
npm run cap:open      # فتح المشروع في Android Studio لبناء APK`}
          </pre>
        </div>
      </section>

      {/* Reset account */}
      <section className="rounded-2xl border border-rose-500/20 bg-[#0F1623] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-100">إعادة تعيين المحفظة</h3>
            <p className="mt-0.5 text-xs text-slate-400">
              يعيد الرصيد إلى $10,000 ويمسح الصفقات المفتوحة وسجل التداول والألغاز.
            </p>
          </div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/12 px-3.5 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              إعادة التعيين
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetAccount();
                  setConfirmReset(false);
                }}
                className="rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-rose-400"
              >
                تأكيد المسح
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-xl border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
              >
                إلغاء
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
