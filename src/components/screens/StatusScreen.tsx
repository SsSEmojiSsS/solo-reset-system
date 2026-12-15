import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Calendar,
  Compass,
  Cpu,
  Download,
  Eye,
  EyeOff,
  FastForward,
  KeyRound,
  Loader2,
  Plane,
  Plus,
  RotateCcw,
  Settings,
  Shield,
  Skull,
  Sparkles,
  Upload,
  Vibrate,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react';
import { useSystem } from '../../context/SystemContext';
import { STAT_META } from '../../data/presets';
import {
  GEMINI_MODEL_OPTIONS,
  GeminiApiError,
  resolveActiveModel,
  testGeminiConnection,
} from '../../services/geminiService';
import type { StatKey } from '../../types/system';
import {
  TOTAL_DAYS,
  computeVitals,
  getActiveDailyQuests,
  getLocalDateString,
  getXpForNextLevel,
} from '../../utils/gameLogic';
import { triggerSystemFeedback } from '../../utils/systemAudio';
import { HolographicBar } from '../ui/HolographicBar';
import { StatRadarChart } from '../ui/StatRadarChart';
import { SystemPanel } from '../ui/SystemPanel';

const STAT_KEYS: StatKey[] = ['STR', 'AGI', 'VIT', 'INT', 'PER'];

export const StatusScreen: React.FC = () => {
  const {
    state,
    currentDayNumber,
    todayRecord,
    hunterRankInfo,
    allocateStatPoint,
    updateProfile,
    simulateNextDay,
    exportBackup,
    importBackup,
    resetAllData,
    pushNotification,
    openTravelModal,
    disableTravelMode,
    updateTravelReturnDate,
    updateAIConfig,
    updatePreferences,
  } = useSystem();

  const { profile, quests, travelMode, aiConfig, preferences } = state;
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [editingName, setEditingName] = useState(profile.name);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [testingApi, setTestingApi] = useState(false);

  const handleTestGemini = async () => {
    setTestingApi(true);
    try {
      const res = await testGeminiConnection(aiConfig);
      pushNotification({
        variant: 'success',
        header: '[ ! ] SİSTEM AI BAĞLANDI',
        title: 'GEMINI ÇEKİRDEĞİ ÇEVRİMİÇİ',
        message: res.reply,
        details: [
          `Aktif Model: ${res.model}`,
          `Gecikme: ${res.latencyMs} ms`,
          'Sistem AI sohbeti, Acil Görevler, Kalori Tarayıcı ve Gün Sonu Raporu hazır!',
        ],
        ctaLabel: 'MÜKEMMEL',
      });
    } catch (err) {
      const msg =
        err instanceof GeminiApiError
          ? err.message
          : 'Bağlantı testi sırasında beklenmeyen bir hata oluştu.';
      pushNotification({
        variant: 'penalty',
        header: '[ ! ] BAĞLANTI HATASI',
        title: 'SİSTEM AI YANIT VERMEDİ',
        message: msg,
        ctaLabel: 'ANLADIM',
      });
    } finally {
      setTestingApi(false);
    }
  };

  const activeQuests = useMemo(
    () => getActiveDailyQuests(quests, travelMode.enabled),
    [quests, travelMode.enabled]
  );

  const completedRegularToday = useMemo(
    () => activeQuests.filter((q) => todayRecord.completedQuestIds.includes(q.id)).length,
    [activeQuests, todayRecord.completedQuestIds]
  );

  const vitals = useMemo(
    () => computeVitals(profile, todayRecord, activeQuests.length, completedRegularToday),
    [profile, todayRecord, activeQuests.length, completedRegularToday]
  );

  const xpNeeded = getXpForNextLevel(profile.level);

  const handleExportJson = () => {
    const json = exportBackup();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `solo-reset-yedek-${getLocalDateString()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    pushNotification({
      variant: 'success',
      header: '[ ! ] SİSTEM BİLDİRİMİ',
      title: 'YEDEK DOSYASI İNDİRİLDİ',
      message:
        'Tüm 66 günlük ilerlemen, görevlerin ve statların JSON dosyası olarak dışa aktarıldı.',
      ctaLabel: 'TAMAM',
    });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const res = importBackup(text);
      if (!res.ok) {
        pushNotification({
          variant: 'penalty',
          header: '[ ! ] VERİ HATASI',
          title: 'YEDEK YÜKLENEMEDİ',
          message: res.error || 'Dosya doğrulanamadı.',
          ctaLabel: 'ANLADIM',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4 pb-6">
      {/* SOLO LEVELING STATUS WINDOW */}
      <SystemPanel
        variant={hunterRankInfo.isMonarch ? 'purple' : 'cyan'}
        innerClassName="p-4 scanlines"
      >
        {/* Iconic Status Window Title */}
        <div className="text-center">
          <div className="inline-block border-y border-cyan-400/60 px-6 py-1">
            <h1 className="font-display text-base font-black tracking-[0.32em] text-cyan-200 glow-text-cyan uppercase">
              DURUM PENCERESİ
            </h1>
          </div>
          <p className="mt-1 font-mono-tech text-[9px] tracking-[0.26em] text-slate-400 uppercase">
            STATUS WINDOW // GÜN {currentDayNumber} / {TOTAL_DAYS}
          </p>
        </div>

        {/* Identity & Rank Header */}
        <div className="mt-4 grid grid-cols-2 gap-3 rounded border border-white/10 bg-black/35 p-3">
          <div>
            <span className="font-mono-tech text-[9px] tracking-widest text-slate-400 uppercase">
              OYUNCU ADI
            </span>
            <div className="mt-0.5 truncate font-display text-base font-extrabold text-white">
              {profile.name}
            </div>
            <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-cyan-300">
              <Award className="h-3.5 w-3.5" />
              <span>{hunterRankInfo.title}</span>
            </div>
          </div>

          <div className="flex flex-col items-end justify-between text-right">
            <div>
              <span className="font-mono-tech text-[9px] tracking-widest text-slate-400 uppercase">
                SEVİYE
              </span>
              <div className="font-display text-2xl font-black leading-none text-white glow-text-cyan">
                {profile.level}
              </div>
            </div>
            <span
              className={`mt-1.5 rounded-xs border px-2 py-0.5 font-display text-[10px] font-black tracking-[0.14em] uppercase ${hunterRankInfo.badgeStyle}`}
            >
              {hunterRankInfo.rank}
            </span>
          </div>
        </div>

        {/* HP, MP & XP Bars */}
        <div className="mt-4 space-y-3">
          <div>
            <HolographicBar
              label="HP (CAN · SU & UYKU)"
              current={vitals.currentHp}
              max={vitals.maxHp}
              color="emerald"
            />
            <p className="mt-0.5 text-right font-mono-tech text-[9px] text-slate-500">
              Su: {todayRecord.waterMl}/{profile.dailyWaterGoalMl}ml · Uyku: {todayRecord.sleepHours}/{profile.dailySleepGoalHours}sa
            </p>
          </div>

          <div>
            <HolographicBar
              label="MP (MANA · ODAK & GÖREV)"
              current={vitals.currentMp}
              max={vitals.maxMp}
              color="blue"
            />
            <p className="mt-0.5 text-right font-mono-tech text-[9px] text-slate-500">
              Görev: {completedRegularToday}/{activeQuests.length} · Odak: {todayRecord.focusMinutes} dk
            </p>
          </div>

          <HolographicBar
            label="XP (SONRAKİ SEVİYE)"
            current={profile.xp}
            max={xpNeeded}
            unit="XP"
            color={hunterRankInfo.isMonarch ? 'purple' : 'cyan'}
          />
        </div>
      </SystemPanel>

      {/* 5 CORE STATS + SVG PENTAGON RADAR + FREE POINT ALLOCATION */}
      <SystemPanel
        variant={profile.freeStatPoints > 0 ? 'purple' : 'blue'}
        innerClassName="p-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="font-mono-tech text-[10px] tracking-[0.18em] text-cyan-400 uppercase">
              [ TEMEL ÖZELLİKLER ]
            </p>
            <h2 className="font-display text-sm font-black tracking-wider text-white uppercase">
              STAT DAĞILIMI &amp; RADAR
            </h2>
          </div>

          <div
            className={`rounded-xs border px-2.5 py-1 text-right ${
              profile.freeStatPoints > 0
                ? 'border-violet-400 bg-violet-500/25 shadow-[0_0_14px_rgba(139,92,246,0.45)] animate-pulse-soft'
                : 'border-slate-700 bg-slate-900/80'
            }`}
          >
            <div className="font-mono-tech text-[9px] tracking-wider text-slate-300 uppercase">
              SERBEST PUAN
            </div>
            <div className="font-mono-tech text-sm font-black text-violet-200">
              +{profile.freeStatPoints}
            </div>
          </div>
        </div>

        {/* SVG Pentagon Radar Chart */}
        <div className="my-2">
          <StatRadarChart stats={profile.stats} isMonarch={hunterRankInfo.isMonarch} />
        </div>

        {profile.freeStatPoints > 0 && (
          <div className="mb-3 flex items-center gap-2 rounded border border-violet-400/50 bg-violet-950/45 px-3 py-2 text-[11px] text-violet-200">
            <Sparkles className="h-4 w-4 shrink-0 text-violet-300" />
            <span>
              Seviye atlayarak kazandığın <strong>{profile.freeStatPoints} Serbest Stat Puanını</strong>{' '}
              aşağıdaki <strong>(+)</strong> butonlarıyla dağıtabilirsin!
            </span>
          </div>
        )}

        {/* 5 Stat Rows */}
        <div className="space-y-2">
          {STAT_KEYS.map((key) => {
            const meta = STAT_META[key];
            const val = profile.stats[key];
            const canAdd = profile.freeStatPoints > 0;

            return (
              <div
                key={key}
                className="flex items-center justify-between rounded border border-white/10 bg-slate-950/75 px-3 py-2"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-11 rounded-xs border py-0.5 text-center font-display text-xs font-black ${meta.bgClass} ${meta.borderClass} ${meta.textClass}`}
                  >
                    {meta.code}
                  </span>
                  <div>
                    <div className="text-xs font-bold text-white">{meta.label}</div>
                    <div className="text-[10px] text-slate-400">{meta.shortDesc}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="min-w-[30px] text-right font-mono-tech text-base font-bold text-white">
                    {val}
                  </span>
                  <button
                    type="button"
                    disabled={!canAdd}
                    onClick={() => allocateStatPoint(key)}
                    aria-label={`${meta.label} statını 1 artır`}
                    className={`flex h-7 w-7 items-center justify-center rounded-xs border transition-all ${
                      canAdd
                        ? 'border-violet-400 bg-violet-500/30 text-white shadow-[0_0_12px_rgba(139,92,246,0.5)] hover:bg-violet-500/45 active:scale-90'
                        : 'border-slate-800 bg-slate-900/60 text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    <Plus className="h-4 w-4 stroke-[2.6]" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </SystemPanel>

      {/* SİSTEM AI BAĞLANTISI (GEMINI REST API PANEL) */}
      <SystemPanel variant="purple" innerClassName="p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-violet-300" />
            <h2 className="font-display text-sm font-black tracking-[0.14em] text-white uppercase">
              SİSTEM AI BAĞLANTISI
            </h2>
          </div>
          <span
            className={`rounded-xs border px-2 py-0.5 font-mono-tech text-[9px] font-bold uppercase ${
              aiConfig.apiKey.trim()
                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                : 'border-amber-400/60 bg-amber-500/15 text-amber-200'
            }`}
          >
            {aiConfig.apiKey.trim() ? 'ANAHTAR KAYITLI' : 'ANAHTAR YOK'}
          </span>
        </div>

        <p className="text-[11px] leading-relaxed text-slate-400">
          Google AI Studio Gemini API anahtarın yalnızca bu cihazdaki{' '}
          <span className="font-mono-tech text-violet-300">localStorage</span> içinde saklanır;
          doğrudan Gemini REST API&apos;ye bağlanır.
        </p>

        {/* API Key Input with Show/Hide */}
        <div>
          <label className="flex items-center gap-1.5 font-mono-tech text-[10px] tracking-wider text-slate-300 uppercase">
            <KeyRound className="h-3 w-3 text-violet-300" />
            Google AI Studio API Anahtarı
          </label>
          <div className="mt-1 flex gap-1.5">
            <input
              type={showApiKey ? 'text' : 'password'}
              value={aiConfig.apiKey}
              onChange={(e) => updateAIConfig({ apiKey: e.target.value })}
              placeholder="AIzaSy..."
              autoComplete="off"
              spellCheck={false}
              className="flex-1 rounded border border-violet-500/40 bg-slate-950/90 px-3 py-2 font-mono-tech text-xs text-white placeholder-slate-600 outline-none focus:border-violet-300"
            />
            <button
              type="button"
              onClick={() => setShowApiKey((v) => !v)}
              aria-label={showApiKey ? 'API anahtarını gizle' : 'API anahtarını göster'}
              className="flex items-center justify-center rounded border border-slate-700 bg-slate-900 px-2.5 text-slate-300 hover:border-violet-400 hover:text-white"
            >
              {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Model Selector Dropdown */}
        <div>
          <label className="block font-mono-tech text-[10px] tracking-wider text-slate-300 uppercase">
            Gemini Model Seçimi
          </label>
          <select
            value={aiConfig.model}
            onChange={(e) => {
              const nextModel = e.target.value;
              updateAIConfig({
                model: nextModel,
                customModel: nextModel === 'custom' ? aiConfig.customModel : '',
              });
            }}
            className="mt-1 w-full rounded border border-violet-500/40 bg-slate-950/95 px-3 py-2 font-mono-tech text-xs text-white outline-none focus:border-violet-300"
          >
            {GEMINI_MODEL_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id} className="bg-slate-950 text-white">
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Manual Model Name Input */}
        <div>
          <label className="block font-mono-tech text-[10px] tracking-wider text-slate-400 uppercase">
            Manuel Model Adı {aiConfig.model === 'custom' ? '(Aktif)' : '(Opsiyonel Geçersiz Kılma)'}
          </label>
          <input
            type="text"
            value={aiConfig.customModel}
            onChange={(e) => updateAIConfig({ customModel: e.target.value })}
            placeholder="Örn: gemini-2.5-flash veya gemini-4-hydrogen"
            spellCheck={false}
            className="mt-1 w-full rounded border border-slate-700 bg-slate-950/90 px-3 py-1.5 font-mono-tech text-xs text-white placeholder-slate-600 outline-none focus:border-violet-300"
          />
          <p className="mt-1 font-mono-tech text-[10px] text-violet-300/80">
            Kullanılacak model: <span className="font-bold">{resolveActiveModel(aiConfig)}</span>
          </p>
        </div>

        {/* Test Connection Button */}
        <button
          type="button"
          disabled={testingApi}
          onClick={handleTestGemini}
          className="flex w-full items-center justify-center gap-2 chamfer-sm border border-violet-400 bg-violet-500/25 py-2.5 font-display text-xs font-extrabold tracking-[0.16em] text-violet-100 uppercase shadow-[0_0_16px_rgba(139,92,246,0.3)] hover:bg-violet-500/35 disabled:opacity-50 active:scale-95"
        >
          {testingApi ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Bağlantı Test Ediliyor...
            </>
          ) : (
            <>
              <Wifi className="h-4 w-4" />
              Bağlantıyı Test Et
            </>
          )}
        </button>
      </SystemPanel>

      {/* SETTINGS & DATA BACKUP */}
      <SystemPanel variant="cyan" innerClassName="p-4 space-y-4">
        <div className="flex items-center gap-2">
          <Settings className="h-4 w-4 text-cyan-300" />
          <h2 className="font-display text-sm font-black tracking-[0.14em] text-white uppercase">
            SİSTEM AYARLARI &amp; VERİ YÖNETİMİ
          </h2>
        </div>

        {/* Player Name Edit */}
        <div>
          <label className="block font-mono-tech text-[10px] tracking-wider text-slate-400 uppercase">
            OYUNCU ADI
          </label>
          <div className="mt-1 flex gap-2">
            <input
              type="text"
              value={editingName}
              onChange={(e) => setEditingName(e.target.value)}
              maxLength={28}
              className="flex-1 rounded border border-cyan-500/35 bg-slate-950/90 px-3 py-1.5 text-xs text-white outline-none focus:border-cyan-300"
            />
            <button
              type="button"
              onClick={() => {
                if (!editingName.trim()) return;
                updateProfile({ name: editingName.trim() });
                pushNotification({
                  variant: 'info',
                  title: 'KİMLİK GÜNCELLENDİ',
                  message: `Oyuncu adı "${editingName.trim()}" olarak kaydedildi.`,
                  ctaLabel: 'TAMAM',
                });
              }}
              className="rounded border border-cyan-400/70 bg-cyan-500/20 px-3 py-1.5 font-display text-[11px] font-bold text-cyan-100 uppercase hover:bg-cyan-500/35"
            >
              Kaydet
            </button>
          </div>
        </div>

        {/* Travel Protocol (Seyahat Modu) Control */}
        <div className="rounded border border-teal-500/40 bg-teal-950/25 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {travelMode.enabled ? (
                <Compass className="h-4 w-4 text-teal-300 animate-pulse" />
              ) : (
                <Plane className="h-4 w-4 text-teal-400" />
              )}
              <div>
                <div className="font-display text-xs font-extrabold tracking-wider text-teal-100 uppercase">
                  Seyahat Modu (Sefer Protokolü)
                </div>
                <p className="text-[10px] text-slate-400">
                  {travelMode.enabled
                    ? 'Aktif — Seri Koruması & Ceza Kalkanı devrede'
                    : 'Seyahatte serini ve Ceza Kalkanını korur'}
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={travelMode.enabled}
              aria-label="Seyahat Modu Ayarı"
              onClick={() => (travelMode.enabled ? disableTravelMode() : openTravelModal())}
              className={`relative inline-flex h-5 w-10 shrink-0 items-center rounded-full border transition-all ${
                travelMode.enabled
                  ? 'border-teal-300 bg-teal-500/40 shadow-[0_0_10px_rgba(45,212,191,0.5)]'
                  : 'border-slate-600 bg-slate-900'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 rounded-full transition-transform ${
                  travelMode.enabled
                    ? 'translate-x-5 bg-teal-200 shadow-[0_0_8px_#2dd4bf]'
                    : 'translate-x-0.5 bg-slate-400'
                }`}
              />
            </button>
          </div>

          {travelMode.enabled && (
            <div className="mt-2.5 border-t border-teal-500/25 pt-2.5">
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-1 font-mono-tech text-[10px] text-teal-200 uppercase">
                  <Calendar className="h-3 w-3" />
                  Dönüş Tarihi (Opsiyonel)
                </label>
                {travelMode.returnDate && (
                  <button
                    type="button"
                    onClick={() => updateTravelReturnDate(null)}
                    className="font-mono-tech text-[10px] text-teal-300 hover:underline"
                  >
                    Süresiz Yap
                  </button>
                )}
              </div>
              <input
                type="date"
                min={getLocalDateString()}
                value={travelMode.returnDate || ''}
                onChange={(e) => updateTravelReturnDate(e.target.value || null)}
                className="mt-1.5 w-full rounded border border-teal-500/40 bg-slate-950/90 px-2.5 py-1.5 font-mono-tech text-xs text-white outline-none focus:border-teal-300"
              />
            </div>
          )}
        </div>

        {/* Sound & Haptics Preferences */}
        <div className="space-y-2.5 rounded border border-cyan-500/30 bg-slate-950/70 p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {preferences.soundEnabled ? (
                <Volume2 className="h-4 w-4 text-cyan-300" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-500" />
              )}
              <div>
                <div className="font-display text-xs font-extrabold tracking-wider text-white uppercase">
                  Sistem Ses Efektleri
                </div>
                <p className="text-[10px] text-slate-400">
                  Web Audio API sentezli sci-fi onay, seviye ve alarm sesleri
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={preferences.soundEnabled}
              aria-label="Sistem Ses Efektleri"
              onClick={() => updatePreferences({ soundEnabled: !preferences.soundEnabled })}
              className={`relative inline-flex h-5 w-10 shrink-0 items-center rounded-full border transition-all ${
                preferences.soundEnabled
                  ? 'border-cyan-300 bg-cyan-500/35 shadow-[0_0_10px_rgba(0,212,255,0.45)]'
                  : 'border-slate-600 bg-slate-900'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 rounded-full transition-transform ${
                  preferences.soundEnabled
                    ? 'translate-x-5 bg-cyan-200'
                    : 'translate-x-0.5 bg-slate-400'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-2.5">
            <div className="flex items-center gap-2">
              <Vibrate
                className={`h-4 w-4 ${
                  preferences.hapticsEnabled ? 'text-violet-300' : 'text-slate-500'
                }`}
              />
              <div>
                <div className="font-display text-xs font-extrabold tracking-wider text-white uppercase">
                  Mobil Titreşim (Haptics)
                </div>
                <p className="text-[10px] text-slate-400">
                  Görev tamamlama ve seviye atlamada dokunsal geri bildirim
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={preferences.hapticsEnabled}
              aria-label="Mobil Titreşim"
              onClick={() => updatePreferences({ hapticsEnabled: !preferences.hapticsEnabled })}
              className={`relative inline-flex h-5 w-10 shrink-0 items-center rounded-full border transition-all ${
                preferences.hapticsEnabled
                  ? 'border-violet-300 bg-violet-500/35 shadow-[0_0_10px_rgba(139,92,246,0.45)]'
                  : 'border-slate-600 bg-slate-900'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 rounded-full transition-transform ${
                  preferences.hapticsEnabled
                    ? 'translate-x-5 bg-violet-200'
                    : 'translate-x-0.5 bg-slate-400'
                }`}
              />
            </button>
          </div>

          <div className="flex gap-1.5 border-t border-white/10 pt-2">
            <button
              type="button"
              onClick={() =>
                triggerSystemFeedback('quest', {
                  soundEnabled: true,
                  hapticsEnabled: preferences.hapticsEnabled,
                })
              }
              className="flex-1 rounded border border-cyan-500/40 bg-cyan-500/15 py-1 font-mono-tech text-[10px] font-bold text-cyan-200 hover:bg-cyan-500/25 active:scale-95"
            >
              Onay Sesi
            </button>
            <button
              type="button"
              onClick={() =>
                triggerSystemFeedback('levelup', {
                  soundEnabled: true,
                  hapticsEnabled: preferences.hapticsEnabled,
                })
              }
              className="flex-1 rounded border border-violet-500/40 bg-violet-500/15 py-1 font-mono-tech text-[10px] font-bold text-violet-200 hover:bg-violet-500/25 active:scale-95"
            >
              Seviye Akoru
            </button>
            <button
              type="button"
              onClick={() =>
                triggerSystemFeedback('alarm', {
                  soundEnabled: true,
                  hapticsEnabled: preferences.hapticsEnabled,
                })
              }
              className="flex-1 rounded border border-red-500/40 bg-red-500/15 py-1 font-mono-tech text-[10px] font-bold text-red-200 hover:bg-red-500/25 active:scale-95"
            >
              Alarm Tonu
            </button>
          </div>
        </div>

        {/* Difficulty Mode Switch */}
        <div>
          <span className="block font-mono-tech text-[10px] tracking-wider text-slate-400 uppercase">
            ZİNDAN MODU
          </span>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => updateProfile({ mode: 'normal' })}
              className={`flex items-center justify-center gap-1.5 rounded border py-2 font-display text-xs font-bold transition ${
                profile.mode === 'normal'
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                  : 'border-slate-700 bg-slate-950/70 text-slate-400'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              Normal Mod
            </button>
            <button
              type="button"
              onClick={() => updateProfile({ mode: 'hard' })}
              className={`flex items-center justify-center gap-1.5 rounded border py-2 font-display text-xs font-bold transition ${
                profile.mode === 'hard'
                  ? 'border-red-400 bg-red-500/20 text-red-200 shadow-[0_0_12px_rgba(239,68,68,0.25)]'
                  : 'border-slate-700 bg-slate-950/70 text-slate-400'
              }`}
            >
              <Skull className="h-3.5 w-3.5" />
              Ceza (Zor Mod)
            </button>
          </div>
        </div>

        {/* JSON Export / Import */}
        <div className="border-t border-white/10 pt-3">
          <span className="block font-mono-tech text-[10px] tracking-wider text-slate-400 uppercase">
            ÇEVRİMDIŞI VERİ YEDEKLEME (JSON)
          </span>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="flex items-center justify-center gap-1.5 chamfer-sm border border-cyan-400/70 bg-cyan-500/20 py-2.5 font-display text-[11px] font-extrabold tracking-wider text-cyan-100 uppercase hover:bg-cyan-500/35 active:scale-95"
            >
              <Download className="h-3.5 w-3.5" />
              Yedek Al
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-1.5 chamfer-sm border border-blue-400/70 bg-blue-500/20 py-2.5 font-display text-[11px] font-extrabold tracking-wider text-blue-100 uppercase hover:bg-blue-500/35 active:scale-95"
            >
              <Upload className="h-3.5 w-3.5" />
              Yedek Yükle
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>
        </div>

        {/* Next Day Rollover Simulator (helpful for testing Penalty Zone & 66-day progression) */}
        <div className="border-t border-white/10 pt-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="block font-mono-tech text-[10px] tracking-wider text-slate-400 uppercase">
                GÜN GEÇİŞ SİMÜLATÖRÜ
              </span>
              <p className="text-[11px] text-slate-400">
                Yeni güne geçişi ve Ceza Bölgesi mekaniğini anında test et.
              </p>
            </div>
            <button
              type="button"
              onClick={simulateNextDay}
              className="flex shrink-0 items-center gap-1 rounded border border-violet-400/60 bg-violet-500/20 px-2.5 py-1.5 font-display text-[10px] font-extrabold tracking-wider text-violet-200 uppercase hover:bg-violet-500/35 active:scale-95"
            >
              <FastForward className="h-3.5 w-3.5" />
              +1 Gün
            </button>
          </div>
        </div>

        {/* Reset System */}
        <div className="border-t border-white/10 pt-3">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex w-full items-center justify-center gap-1.5 rounded border border-red-500/40 bg-red-950/30 py-2 font-display text-[11px] font-bold tracking-wider text-red-300 uppercase hover:bg-red-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Sistemi Sıfırla (Yeni Uyanış)
            </button>
          ) : (
            <div className="rounded border border-red-500/70 bg-red-950/60 p-3">
              <div className="flex items-center gap-2 text-xs font-bold text-red-200">
                <AlertTriangle className="h-4 w-4 text-red-400" />
                Tüm veriler silinecek. Emin misin?
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded border border-slate-600 bg-slate-900 py-1.5 font-display text-xs font-bold text-slate-300 uppercase"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    resetAllData();
                  }}
                  className="rounded border border-red-400 bg-red-600/40 py-1.5 font-display text-xs font-extrabold text-red-100 uppercase"
                >
                  Evet, Sıfırla
                </button>
              </div>
            </div>
          )}
        </div>
      </SystemPanel>
    </div>
  );
};
