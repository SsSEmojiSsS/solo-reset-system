import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Droplets,
  FileBarChart2,
  Flame,
  Loader2,
  Minus,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ScanLine,
  Sparkles,
  Timer,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { useSystem } from '../../context/SystemContext';
import {
  GeminiApiError,
  analyzeMealWithGemini,
  generateEndOfDayReport,
  type PlayerAIContext,
  type ScannedMealResult,
} from '../../services/geminiService';
import type { ReportGrade } from '../../types/system';
import { getActiveDailyQuests } from '../../utils/gameLogic';
import { SystemPanel } from '../ui/SystemPanel';

const GRADE_STYLES: Record<
  ReportGrade,
  {
    badge: string;
    panel: 'purple' | 'amber' | 'cyan' | 'blue' | 'crimson';
    label: string;
  }
> = {
  S: {
    badge:
      'border-violet-300 bg-violet-500/30 text-violet-100 shadow-[0_0_24px_rgba(139,92,246,0.7)]',
    panel: 'purple',
    label: 'HÜKÜMDAR PERFORMANSI',
  },
  A: {
    badge:
      'border-amber-300 bg-amber-500/25 text-amber-100 shadow-[0_0_20px_rgba(245,158,11,0.55)]',
    panel: 'amber',
    label: 'ELİT AVCI',
  },
  B: {
    badge:
      'border-cyan-300 bg-cyan-500/25 text-cyan-100 shadow-[0_0_18px_rgba(0,212,255,0.5)]',
    panel: 'cyan',
    label: 'GÜÇLÜ DİSİPLİN',
  },
  C: {
    badge:
      'border-blue-300 bg-blue-500/25 text-blue-100 shadow-[0_0_16px_rgba(59,130,246,0.45)]',
    panel: 'blue',
    label: 'GELİŞTİRİLMELİ',
  },
  D: {
    badge:
      'border-red-400 bg-red-500/25 text-red-100 shadow-[0_0_18px_rgba(239,68,68,0.5)]',
    panel: 'crimson',
    label: 'KRİTİK UYARI',
  },
};

export const DungeonToolsPanel: React.FC = () => {
  const {
    state,
    currentDayNumber,
    todayRecord,
    hunterRankInfo,
    adjustWater,
    setSleepHours,
    addFocusMinutes,
    addMealEntry,
    deleteMealEntry,
    saveEndOfDayReport,
    pushNotification,
  } = useSystem();

  const { profile, quests, penaltyQuests, travelMode, aiConfig } = state;

  // --- 1. AI Meal & Macro Scanner ---
  const [mealText, setMealText] = useState('');
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string | null>(null);
  const [scanningMeal, setScanningMeal] = useState(false);
  const [scanResult, setScanResult] = useState<ScannedMealResult | null>(null);
  const mealFileRef = useRef<HTMLInputElement | null>(null);

  const macroGoals = useMemo(() => {
    const kcal = Math.max(1200, profile.dailyCalorieGoal);
    return {
      protein: Math.round((kcal * 0.3) / 4),
      carbs: Math.round((kcal * 0.45) / 4),
      fat: Math.round((kcal * 0.25) / 9),
    };
  }, [profile.dailyCalorieGoal]);

  const handleMealImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      pushNotification({
        variant: 'penalty',
        header: '[ ! ] DOSYA BOYUTU',
        title: 'FOTOĞRAF ÇOK BÜYÜK',
        message: 'Lütfen 8 MB altında bir yemek fotoğrafı seç.',
        ctaLabel: 'TAMAM',
      });
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) return;
      setImagePreviewUrl(dataUrl);
      setImageBase64(dataUrl.slice(commaIdx + 1));
      setImageMimeType(file.type || 'image/jpeg');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const clearMealImage = () => {
    setImagePreviewUrl(null);
    setImageBase64(null);
    setImageMimeType(null);
  };

  const handleScanMeal = async () => {
    if ((!mealText.trim() && !imageBase64) || scanningMeal) return;
    setScanningMeal(true);
    setScanResult(null);

    try {
      const result = await analyzeMealWithGemini(aiConfig, {
        textDescription: mealText.trim() || undefined,
        imageBase64: imageBase64 || undefined,
        imageMimeType: imageMimeType || undefined,
      });
      setScanResult(result);
    } catch (err) {
      const msg =
        err instanceof GeminiApiError
          ? err.message
          : 'Öğün analiz edilirken bir hata oluştu.';
      pushNotification({
        variant: 'penalty',
        header: '[ ! ] TARAYICI HATASI',
        title: 'KALORİ ANALİZİ BAŞARISIZ',
        message: msg,
        ctaLabel: 'ANLADIM',
      });
    } finally {
      setScanningMeal(false);
    }
  };

  const handleCommitScannedMeal = () => {
    if (!scanResult) return;
    addMealEntry({
      name: scanResult.name,
      calories: scanResult.calories,
      protein: scanResult.protein,
      carbs: scanResult.carbs,
      fat: scanResult.fat,
      note: scanResult.note,
    });
    setScanResult(null);
    setMealText('');
    clearMealImage();
  };

  // --- 3. Neon Circular Raid Focus Timer ---
  const [focusMinutesPreset, setFocusMinutesPreset] = useState<number>(25);
  const [customMinutesInput, setCustomMinutesInput] = useState<string>('');
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          addFocusMinutes(focusMinutesPreset);
          return focusMinutesPreset * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, focusMinutesPreset, addFocusMinutes]);

  const applyTimerMinutes = (mins: number) => {
    const safe = Math.max(1, Math.min(180, Math.round(mins)));
    setTimerRunning(false);
    setFocusMinutesPreset(safe);
    setSecondsLeft(safe * 60);
  };

  const totalDurationSec = Math.max(1, focusMinutesPreset * 60);
  const timerProgress = Math.max(
    0,
    Math.min(1, (totalDurationSec - secondsLeft) / totalDurationSec)
  );
  const circleRadius = 64;
  const circleCircumference = 2 * Math.PI * circleRadius;
  const circleDashOffset = circleCircumference * (1 - timerProgress);

  const formattedTimer = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(
    secondsLeft % 60
  ).padStart(2, '0')}`;

  // --- 4. End of Day System Report ---
  const [generatingReport, setGeneratingReport] = useState(false);

  const activeQuests = useMemo(
    () => getActiveDailyQuests(quests, travelMode.enabled),
    [quests, travelMode.enabled]
  );
  const pausedQuests = useMemo(
    () => (travelMode.enabled ? quests.filter((q) => q.pauseOnTravel) : []),
    [quests, travelMode.enabled]
  );

  const handleGenerateReport = async () => {
    if (generatingReport) return;
    setGeneratingReport(true);

    const ctx: PlayerAIContext = {
      profile,
      currentDayNumber,
      hunterRank: hunterRankInfo.rank,
      travelMode,
      todayRecord,
      activeQuests,
      pausedQuests,
      penaltyQuests,
    };

    try {
      const report = await generateEndOfDayReport(aiConfig, ctx);
      saveEndOfDayReport(report);
    } catch (err) {
      const msg =
        err instanceof GeminiApiError
          ? err.message
          : 'Gün sonu raporu oluşturulurken beklenmeyen bir hata oluştu.';
      pushNotification({
        variant: 'penalty',
        header: '[ ! ] RAPOR HATASI',
        title: 'GÜN SONU ANALİZİ BAŞARISIZ',
        message: msg,
        ctaLabel: 'ANLADIM',
      });
    } finally {
      setGeneratingReport(false);
    }
  };

  const meals = todayRecord.meals || [];
  const report = todayRecord.endOfDayReport;

  return (
    <div className="space-y-4">
      {/* 1. AI KALORİ & MAKRO TARAYICI */}
      <SystemPanel variant="cyan" innerClassName="p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ScanLine className="h-4 w-4 text-cyan-300" />
            <div>
              <h2 className="font-display text-xs font-black tracking-[0.14em] text-white uppercase">
                AI KALORİ &amp; MAKRO TARAYICI
              </h2>
              <p className="text-[10px] text-slate-400">
                Yediğini yaz veya fotoğraf yükle; Gemini makroları hesaplasın.
              </p>
            </div>
          </div>
          <span className="font-mono-tech text-xs font-bold text-orange-300">
            {todayRecord.caloriesKcal}/{profile.dailyCalorieGoal}
          </span>
        </div>

        {/* Daily Calories + Macros Summary Bars */}
        <div className="space-y-2 rounded border border-white/10 bg-slate-950/75 p-2.5">
          <div>
            <div className="mb-1 flex items-center justify-between text-[10px]">
              <span className="inline-flex items-center gap-1 font-display font-bold text-orange-300 uppercase">
                <Flame className="h-3 w-3" />
                Kalori
              </span>
              <span className="font-mono-tech text-slate-200">
                {todayRecord.caloriesKcal} / {profile.dailyCalorieGoal} kcal
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-900">
              <div
                className="h-full bg-gradient-to-r from-orange-600 via-amber-400 to-yellow-300 transition-all duration-300"
                style={{
                  width: `${Math.min(
                    100,
                    (todayRecord.caloriesKcal / Math.max(1, profile.dailyCalorieGoal)) * 100
                  )}%`,
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-0.5">
            <div>
              <div className="flex justify-between font-mono-tech text-[9.5px]">
                <span className="text-cyan-300">PROT</span>
                <span className="text-slate-200">
                  {todayRecord.proteinG ?? 0}/{macroGoals.protein}g
                </span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-900">
                <div
                  className="h-full bg-cyan-400"
                  style={{
                    width: `${Math.min(
                      100,
                      ((todayRecord.proteinG ?? 0) / Math.max(1, macroGoals.protein)) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-mono-tech text-[9.5px]">
                <span className="text-violet-300">KARB</span>
                <span className="text-slate-200">
                  {todayRecord.carbsG ?? 0}/{macroGoals.carbs}g
                </span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-900">
                <div
                  className="h-full bg-violet-400"
                  style={{
                    width: `${Math.min(
                      100,
                      ((todayRecord.carbsG ?? 0) / Math.max(1, macroGoals.carbs)) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-mono-tech text-[9.5px]">
                <span className="text-amber-300">YAĞ</span>
                <span className="text-slate-200">
                  {todayRecord.fatG ?? 0}/{macroGoals.fat}g
                </span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-900">
                <div
                  className="h-full bg-amber-400"
                  style={{
                    width: `${Math.min(
                      100,
                      ((todayRecord.fatG ?? 0) / Math.max(1, macroGoals.fat)) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Scanner Input + Photo Upload */}
        <div className="space-y-2">
          <div className="flex gap-1.5">
            <input
              type="text"
              value={mealText}
              onChange={(e) => setMealText(e.target.value)}
              placeholder="Örn: 180g ızgara tavuk, 1 kase pilav, ayran..."
              className="flex-1 rounded border border-cyan-500/40 bg-slate-950/90 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-300"
            />
            <button
              type="button"
              onClick={() => mealFileRef.current?.click()}
              aria-label="Yemek fotoğrafı yükle veya çek"
              className={`flex items-center justify-center rounded border px-2.5 transition active:scale-95 ${
                imagePreviewUrl
                  ? 'border-teal-300 bg-teal-500/25 text-teal-100'
                  : 'border-cyan-500/45 bg-slate-900 text-cyan-200 hover:border-cyan-300'
              }`}
            >
              <Camera className="h-4 w-4" />
            </button>
            <input
              ref={mealFileRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleMealImageChange}
              className="hidden"
            />
          </div>

          {imagePreviewUrl && (
            <div className="relative flex items-center gap-2.5 rounded border border-teal-400/50 bg-teal-950/30 p-2">
              <img
                src={imagePreviewUrl}
                alt="Seçilen öğün fotoğrafı"
                className="h-12 w-12 rounded object-cover border border-teal-400/40"
              />
              <div className="flex-1 text-[11px] text-teal-100">
                Fotoğraf hazır (Gemini Vision ile taranacak)
              </div>
              <button
                type="button"
                onClick={clearMealImage}
                aria-label="Fotoğrafı kaldır"
                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          <button
            type="button"
            disabled={scanningMeal || (!mealText.trim() && !imageBase64)}
            onClick={handleScanMeal}
            className="flex w-full items-center justify-center gap-1.5 chamfer-sm border border-cyan-300 bg-cyan-500/25 py-2 font-display text-xs font-extrabold tracking-[0.14em] text-cyan-100 uppercase shadow-[0_0_14px_rgba(0,212,255,0.25)] hover:bg-cyan-500/35 disabled:opacity-45 active:scale-95"
          >
            {scanningMeal ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Besin Değerleri Taranıyor...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                AI ile Kalori &amp; Makro Tara
              </>
            )}
          </button>
        </div>

        {/* Scan Result Preview */}
        {scanResult && (
          <div className="rounded border border-emerald-400/60 bg-emerald-950/35 p-3 animate-system-boot">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-display text-xs font-extrabold text-emerald-200 uppercase">
                  {scanResult.name}
                </p>
                <p className="mt-0.5 text-[10.5px] text-slate-300">{scanResult.note}</p>
              </div>
              <span className="shrink-0 font-mono-tech text-sm font-black text-orange-300">
                {scanResult.calories} kcal
              </span>
            </div>

            <div className="mt-2 grid grid-cols-3 gap-1.5 text-center font-mono-tech text-[10px]">
              <div className="rounded bg-black/40 py-1 text-cyan-200">
                P: <strong>{scanResult.protein}g</strong>
              </div>
              <div className="rounded bg-black/40 py-1 text-violet-200">
                K: <strong>{scanResult.carbs}g</strong>
              </div>
              <div className="rounded bg-black/40 py-1 text-amber-200">
                Y: <strong>{scanResult.fat}g</strong>
              </div>
            </div>

            <div className="mt-2.5 flex gap-2">
              <button
                type="button"
                onClick={() => setScanResult(null)}
                className="rounded border border-slate-700 bg-slate-900 px-3 py-1.5 font-display text-[10px] font-bold text-slate-300 uppercase"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={handleCommitScannedMeal}
                className="flex flex-1 items-center justify-center gap-1 chamfer-sm border border-emerald-300 bg-emerald-500/25 py-1.5 font-display text-[11px] font-extrabold tracking-wider text-emerald-100 uppercase hover:bg-emerald-500/35 active:scale-95"
              >
                <Check className="h-3.5 w-3.5" />
                Günlük Barlara Ekle
              </button>
            </div>
          </div>
        )}

        {/* Meal History List */}
        {meals.length > 0 && (
          <div className="space-y-1.5 border-t border-white/10 pt-2.5">
            <div className="flex items-center gap-1.5 font-mono-tech text-[10px] tracking-wider text-slate-400 uppercase">
              <Utensils className="h-3 w-3 text-cyan-400" />
              Bugünkü Öğün Geçmişi ({meals.length})
            </div>
            <div className="max-h-[160px] space-y-1.5 overflow-y-auto pr-1">
              {meals.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded border border-white/10 bg-slate-950/80 px-2.5 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-white">{m.name}</p>
                    <p className="font-mono-tech text-[10px] text-slate-400">
                      <span className="text-orange-300">{m.calories} kcal</span> · P:{m.protein}g ·
                      K:{m.carbs}g · Y:{m.fat}g
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteMealEntry(m.id)}
                    aria-label={`${m.name} öğününü sil`}
                    className="rounded p-1.5 text-slate-500 hover:bg-red-500/15 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </SystemPanel>

      {/* 2. SU & UYKU TAKİBİ (HP KAYNAĞI) */}
      <SystemPanel variant="blue" innerClassName="p-3.5 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Droplets className="h-4 w-4 text-cyan-300" />
            <h2 className="font-display text-xs font-black tracking-[0.14em] text-white uppercase">
              SU &amp; UYKU TAKİBİ (HP)
            </h2>
          </div>
          <span className="font-mono-tech text-[10px] text-emerald-300">
            HP BARINI BESLER
          </span>
        </div>

        {/* Water with +250ml / +500ml quick buttons */}
        <div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-display font-bold text-cyan-200 uppercase">Su Tüketimi</span>
            <span className="font-mono-tech font-bold text-white">
              {todayRecord.waterMl} / {profile.dailyWaterGoalMl} ml
            </span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-950 border border-white/10">
            <div
              className="h-full bg-gradient-to-r from-blue-600 via-cyan-400 to-sky-300 transition-all duration-300"
              style={{
                width: `${Math.min(
                  100,
                  (todayRecord.waterMl / Math.max(1, profile.dailyWaterGoalMl)) * 100
                )}%`,
              }}
            />
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => adjustWater(-250)}
              className="flex items-center justify-center gap-1 rounded border border-slate-700 bg-slate-900/90 py-1.5 font-mono-tech text-[11px] font-bold text-slate-300 hover:border-slate-500 active:scale-95"
            >
              <Minus className="h-3 w-3" />
              250 ml
            </button>
            <button
              type="button"
              onClick={() => adjustWater(250)}
              className="flex items-center justify-center gap-1 rounded border border-cyan-400/70 bg-cyan-500/20 py-1.5 font-mono-tech text-[11px] font-bold text-cyan-100 hover:bg-cyan-500/35 active:scale-95"
            >
              <Plus className="h-3 w-3" />
              250 ml
            </button>
            <button
              type="button"
              onClick={() => adjustWater(500)}
              className="flex items-center justify-center gap-1 rounded border border-blue-400/80 bg-blue-500/25 py-1.5 font-mono-tech text-[11px] font-bold text-blue-100 hover:bg-blue-500/40 active:scale-95"
            >
              <Plus className="h-3 w-3" />
              500 ml
            </button>
          </div>
        </div>

        {/* Sleep Tracker */}
        <div className="border-t border-white/10 pt-3">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-display font-bold text-violet-200 uppercase">
              <Moon className="h-3.5 w-3.5 text-violet-300" />
              Günlük Uyku
            </span>
            <span className="font-mono-tech font-bold text-white">
              {todayRecord.sleepHours} / {profile.dailySleepGoalHours} saat
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={() => setSleepHours(todayRecord.sleepHours - 0.5)}
              aria-label="Uyku azalt"
              className="flex h-7 w-8 items-center justify-center rounded border border-slate-700 bg-slate-900 text-slate-300 hover:border-violet-400 active:scale-95"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <div className="flex flex-1 justify-center gap-1">
              {[6, 7, 7.5, 8].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setSleepHours(h)}
                  className={`flex-1 rounded border py-1 font-mono-tech text-[10px] font-bold transition ${
                    todayRecord.sleepHours === h
                      ? 'border-violet-400 bg-violet-500/30 text-white'
                      : 'border-slate-800 bg-slate-950/80 text-slate-400 hover:border-violet-500/50'
                  }`}
                >
                  {h}s
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setSleepHours(todayRecord.sleepHours + 0.5)}
              aria-label="Uyku artır"
              className="flex h-7 w-8 items-center justify-center rounded border border-violet-400/70 bg-violet-500/20 text-violet-200 hover:bg-violet-500/35 active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </SystemPanel>

      {/* 3. ZİNDAN ODAKLANMA SAYACI (NEON CIRCULAR POMODORO / RAID TIMER) */}
      <SystemPanel variant="purple" innerClassName="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Timer className="h-4 w-4 text-violet-300" />
            <h2 className="font-display text-xs font-black tracking-[0.14em] text-violet-100 uppercase">
              ZİNDAN ODAKLANMA SAYACI (RAID)
            </h2>
          </div>
          <span className="font-mono-tech text-[10px] font-bold text-violet-300">
            Bugün: {todayRecord.focusMinutes} dk
          </span>
        </div>

        {/* Neon SVG Circular Ring */}
        <div className="my-3 flex flex-col items-center justify-center">
          <div className="relative flex h-40 w-40 items-center justify-center">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 150 150">
              <defs>
                <linearGradient id="raidRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#00d4ff" />
                  <stop offset="55%" stopColor="#8b5cf6" />
                  <stop offset="100%" stopColor="#d946ef" />
                </linearGradient>
                <filter id="raidGlow" x="-25%" y="-25%" width="150%" height="150%">
                  <feGaussianBlur stdDeviation="3.2" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <circle
                cx="75"
                cy="75"
                r={circleRadius}
                fill="rgba(5, 11, 24, 0.75)"
                stroke="rgba(148, 163, 184, 0.16)"
                strokeWidth="7"
              />
              <circle
                cx="75"
                cy="75"
                r={circleRadius}
                fill="none"
                stroke="url(#raidRingGrad)"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circleCircumference}
                strokeDashoffset={circleDashOffset}
                filter="url(#raidGlow)"
                className="transition-all duration-500 ease-linear"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono-tech text-3xl font-black tracking-wider text-white glow-text-purple">
                {formattedTimer}
              </span>
              <span className="mt-0.5 font-display text-[9px] font-bold tracking-[0.2em] text-cyan-300 uppercase">
                {timerRunning ? 'RAİD AKTİF' : `${focusMinutesPreset} DK HEDEF`}
              </span>
            </div>
          </div>
        </div>

        {/* Presets: 25 / 45 / 60 + Custom */}
        <div className="flex items-center gap-1.5">
          {[25, 45, 60].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => applyTimerMinutes(m)}
              className={`flex-1 rounded-xs border py-1.5 font-mono-tech text-[11px] font-bold transition ${
                focusMinutesPreset === m
                  ? 'border-violet-300 bg-violet-500/35 text-white shadow-[0_0_10px_rgba(139,92,246,0.45)]'
                  : 'border-slate-700 bg-slate-950/80 text-slate-400 hover:border-violet-500/50'
              }`}
            >
              {m} dk
            </button>
          ))}
          <div className="flex w-24 items-center gap-1">
            <input
              type="number"
              min={1}
              max={180}
              value={customMinutesInput}
              onChange={(e) => setCustomMinutesInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && customMinutesInput) {
                  applyTimerMinutes(Number(customMinutesInput));
                }
              }}
              placeholder="Özel"
              className="w-14 rounded-xs border border-slate-700 bg-slate-950 px-1.5 py-1.5 text-center font-mono-tech text-[11px] text-white placeholder-slate-500 outline-none focus:border-violet-300"
            />
            <button
              type="button"
              onClick={() => {
                if (customMinutesInput) applyTimerMinutes(Number(customMinutesInput));
              }}
              className="rounded-xs border border-violet-500/50 bg-violet-500/20 px-1.5 py-1.5 font-mono-tech text-[10px] font-bold text-violet-200"
            >
              OK
            </button>
          </div>
        </div>

        {/* Timer Controls */}
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTimerRunning((r) => !r)}
            className="flex flex-1 items-center justify-center gap-1.5 chamfer-sm border border-violet-300 bg-violet-500/30 py-2 font-display text-xs font-extrabold tracking-[0.14em] text-white uppercase shadow-[0_0_14px_rgba(139,92,246,0.35)] hover:bg-violet-500/45 active:scale-95"
          >
            {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {timerRunning ? 'Duraklat' : 'Raid Başlat'}
          </button>
          <button
            type="button"
            onClick={() => {
              setTimerRunning(false);
              setSecondsLeft(focusMinutesPreset * 60);
            }}
            aria-label="Sayacı sıfırla"
            className="rounded border border-slate-700 bg-slate-900/90 p-2 text-slate-300 hover:border-violet-400 active:scale-95"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setTimerRunning(false);
              addFocusMinutes(focusMinutesPreset);
              setSecondsLeft(focusMinutesPreset * 60);
            }}
            className="rounded border border-cyan-400/60 bg-cyan-500/15 px-2.5 py-2 font-mono-tech text-[10px] font-bold text-cyan-200 hover:bg-cyan-500/30 active:scale-95"
          >
            Tamamla
          </button>
        </div>
      </SystemPanel>

      {/* 4. GÜN SONU SİSTEM RAPORU */}
      <SystemPanel
        variant={report ? GRADE_STYLES[report.grade].panel : 'cyan'}
        innerClassName="p-3.5 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileBarChart2 className="h-4 w-4 text-cyan-300" />
            <div>
              <h2 className="font-display text-xs font-black tracking-[0.14em] text-white uppercase">
                GÜN SONU SİSTEM RAPORU
              </h2>
              <p className="text-[10px] text-slate-400">
                Gemini gününü S / A / B / C / D notuyla puanlasın.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={generatingReport}
          onClick={handleGenerateReport}
          className="flex w-full items-center justify-center gap-2 chamfer-sm border border-cyan-300 bg-cyan-500/20 py-2.5 font-display text-xs font-extrabold tracking-[0.14em] text-cyan-100 uppercase shadow-[0_0_16px_rgba(0,212,255,0.25)] hover:bg-cyan-500/35 disabled:opacity-50 active:scale-95"
        >
          {generatingReport ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Sistem Günü Puanlıyor...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              {report ? 'Günü Yeniden Değerlendir' : 'Gün Sonu Raporu Oluştur'}
            </>
          )}
        </button>

        {report && (
          <div className="space-y-2.5 rounded border border-white/15 bg-black/45 p-3 animate-system-boot">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center chamfer-sm border-2 font-display text-3xl font-black ${
                  GRADE_STYLES[report.grade].badge
                }`}
              >
                {report.grade}
              </div>
              <div className="min-w-0 flex-1">
                <span className="font-mono-tech text-[9.5px] font-bold tracking-widest text-cyan-300 uppercase">
                  {GRADE_STYLES[report.grade].label}
                </span>
                <h3 className="font-display text-sm font-black leading-snug text-white">
                  {report.headline}
                </h3>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-slate-200">{report.summary}</p>

            {report.strengths.length > 0 && (
              <div className="space-y-1">
                <span className="font-mono-tech text-[9.5px] font-bold text-emerald-300 uppercase">
                  GÜÇLÜ YÖNLER
                </span>
                {report.strengths.map((s, idx) => (
                  <p key={idx} className="text-[11px] text-emerald-100/90">
                    + {s}
                  </p>
                ))}
              </div>
            )}

            {report.improvements.length > 0 && (
              <div className="space-y-1">
                <span className="font-mono-tech text-[9.5px] font-bold text-amber-300 uppercase">
                  GELİŞİM ALANI
                </span>
                {report.improvements.map((imp, idx) => (
                  <p key={idx} className="text-[11px] text-amber-100/90">
                    ! {imp}
                  </p>
                ))}
              </div>
            )}

            <div className="rounded border border-cyan-400/40 bg-cyan-950/35 px-2.5 py-2 text-[11px] text-cyan-100">
              <strong className="font-display text-cyan-300">YARININ EMRİ: </strong>
              {report.tomorrowOrder}
            </div>
          </div>
        )}
      </SystemPanel>
    </div>
  );
};
