import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Flame,
  Moon,
  Plus,
  Shield,
  Skull,
  Sparkles,
  User,
} from 'lucide-react';
import { useSystem } from '../../context/SystemContext';
import { DIFFICULTY_META, STARTER_QUEST_PRESETS, STAT_META } from '../../data/presets';
import type { DifficultyRank, GameMode, StatKey } from '../../types/system';
import { SystemPanel } from '../ui/SystemPanel';

interface CustomDraftQuest {
  key: string;
  title: string;
  description: string;
  difficulty: DifficultyRank;
  stat: StatKey;
}

export const AwakeningFlow: React.FC = () => {
  const { completeOnboarding } = useSystem();

  // step 0 = iconic notification gate, 1..3 = 3-step quick setup
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [refusedWarning, setRefusedWarning] = useState(false);

  const [playerName, setPlayerName] = useState('');
  const [mode, setMode] = useState<GameMode>('hard');
  const [dailyCalorieGoal, setDailyCalorieGoal] = useState(2200);
  const [dailyWaterGoalMl, setDailyWaterGoalMl] = useState(2500);
  const [dailySleepGoalHours, setDailySleepGoalHours] = useState(7.5);

  const [selectedKeys, setSelectedKeys] = useState<string[]>(() =>
    STARTER_QUEST_PRESETS.filter((p) => p.defaultSelected).map((p) => p.key)
  );
  const [customQuests, setCustomQuests] = useState<CustomDraftQuest[]>([]);
  const [newQuestTitle, setNewQuestTitle] = useState('');

  const allTemplates = [...STARTER_QUEST_PRESETS, ...customQuests];

  const toggleQuestKey = (key: string) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleAddCustomStarter = () => {
    const trimmed = newQuestTitle.trim();
    if (!trimmed) return;
    const key = `custom_${Date.now()}`;
    setCustomQuests((prev) => [
      ...prev,
      {
        key,
        title: trimmed,
        description: 'Özel başlangıç görevi',
        difficulty: 'C',
        stat: 'PER',
      },
    ]);
    setSelectedKeys((prev) => [...prev, key]);
    setNewQuestTitle('');
  };

  const handleFinish = () => {
    const chosen = allTemplates.filter((t) => selectedKeys.includes(t.key));
    if (chosen.length === 0) return;

    completeOnboarding({
      name: playerName.trim() || 'Sung Jin-Woo',
      mode,
      dailyCalorieGoal,
      dailyWaterGoalMl,
      dailySleepGoalHours,
      starterQuests: chosen.map((q) => ({
        title: q.title,
        description: q.description,
        difficulty: q.difficulty,
        stat: q.stat,
        pauseOnTravel: 'pauseOnTravel' in q ? Boolean(q.pauseOnTravel) : false,
      })),
    });
  };

  // STEP 0: Iconic Solo Leveling Awakening Window
  if (step === 0) {
    return (
      <div className="system-grid-bg relative flex min-h-[100dvh] flex-col items-center justify-center px-5 py-8">
        {/* Ambient holographic aura */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-500/15 blur-3xl" />

        <div className="w-full max-w-[360px] animate-system-boot">
          {/* Top brand tag */}
          <div className="mb-5 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/40 bg-cyan-950/50 px-3 py-1 font-mono-tech text-[10px] tracking-[0.22em] text-cyan-300 uppercase">
              <Sparkles className="h-3 w-3" />
              LIFE RESET // 66 GÜN
            </span>
          </div>

          <SystemPanel variant="cyan" innerClassName="p-6 scanlines">
            <div className="flex items-center justify-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-xs border border-cyan-400/80 bg-cyan-500/20 font-display text-xs font-black text-cyan-200 shadow-[0_0_12px_rgba(0,212,255,0.5)]">
                !
              </span>
              <h1 className="font-display text-sm font-black tracking-[0.22em] text-cyan-300 glow-text-cyan uppercase">
                SİSTEM BİLDİRİMİ
              </h1>
            </div>

            <div className="my-4 h-[1px] bg-gradient-to-r from-transparent via-cyan-400/75 to-transparent" />

            <p className="text-center font-display text-[17px] font-bold leading-snug text-white">
              Bir <span className="text-cyan-300 glow-text-cyan">&apos;Oyuncu&apos;</span> olma
              şartlarını tamamladın.
            </p>
            <p className="mt-2.5 text-center text-sm font-medium text-slate-300">
              Kabul ediyor musun?
            </p>

            {refusedWarning && (
              <div className="mt-4 rounded border border-red-500/60 bg-red-950/60 p-2.5 text-center text-[11px] font-medium text-red-200 animate-system-boot">
                <span className="font-display font-bold text-red-400">[ UYARI ] </span>
                Reddedersen kalbin 0.02 saniye içinde duracaktır. 66 günlük uyanışı kabul et!
              </div>
            )}

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="chamfer-sm border border-cyan-300 bg-cyan-500/25 py-3 font-display text-xs font-extrabold tracking-[0.18em] text-cyan-100 uppercase shadow-[0_0_20px_rgba(0,212,255,0.4)] transition-all hover:bg-cyan-500/40 active:scale-95"
              >
                [ KABUL ET ]
              </button>
              <button
                type="button"
                onClick={() => setRefusedWarning(true)}
                className="chamfer-sm border border-slate-600/80 bg-slate-900/70 py-3 font-display text-xs font-bold tracking-[0.16em] text-slate-400 uppercase transition-all hover:border-red-500/60 hover:text-red-300 active:scale-95"
              >
                [ REDDET ]
              </button>
            </div>
          </SystemPanel>

          <p className="mt-5 text-center font-mono-tech text-[10px] tracking-[0.18em] text-slate-500 uppercase">
            ÇEVRİMDIŞI ÖNCELİKLİ · VERİLER CİHAZDA SAKLANIR
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="system-grid-bg flex min-h-[100dvh] flex-col px-4 pt-safe pb-safe">
      {/* Top progress header */}
      <div className="mx-auto w-full max-w-[420px] pt-3 pb-3">
        <div className="flex items-center justify-between">
          <span className="font-display text-xs font-extrabold tracking-[0.2em] text-cyan-300 uppercase glow-text-cyan">
            [ ! ] UYANIŞ KURULUMU
          </span>
          <span className="font-mono-tech text-xs font-bold text-slate-400">
            ADIM {step} / 3
          </span>
        </div>

        {/* 3-segment progress bar */}
        <div className="mt-2.5 grid grid-cols-3 gap-1.5">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-xs transition-all duration-300 ${
                idx <= step
                  ? 'bg-gradient-to-r from-blue-500 to-cyan-300 shadow-[0_0_10px_rgba(0,212,255,0.65)]'
                  : 'bg-slate-800/90'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Main step body */}
      <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-between pb-4">
        <div className="animate-system-boot">
          {step === 1 && (
            <div className="space-y-4">
              <SystemPanel variant="cyan" innerClassName="p-4">
                <div className="flex items-center gap-2 text-cyan-300">
                  <User className="h-4 w-4" />
                  <h2 className="font-display text-sm font-extrabold tracking-[0.14em] uppercase">
                    OYUNCU KİMLİĞİ
                  </h2>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Sistem seni hangi isimle tanısın?
                </p>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Örn: Emirhan veya Sung Jin-Woo"
                  maxLength={28}
                  className="mt-3 w-full rounded border border-cyan-500/40 bg-slate-950/85 px-3.5 py-2.5 text-sm font-medium text-white placeholder-slate-500 outline-none transition focus:border-cyan-300 focus:shadow-[0_0_14px_rgba(0,212,255,0.25)]"
                />
              </SystemPanel>

              <SystemPanel variant={mode === 'hard' ? 'crimson' : 'blue'} innerClassName="p-4">
                <h2 className="font-display text-sm font-extrabold tracking-[0.14em] text-white uppercase">
                  ZİNDAN ZORLUK MODU
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  66 gün boyunca Sistem kurallarını belirle.
                </p>

                <div className="mt-3.5 space-y-2.5">
                  {/* Normal Mode */}
                  <button
                    type="button"
                    onClick={() => setMode('normal')}
                    className={`w-full rounded border p-3.5 text-left transition-all ${
                      mode === 'normal'
                        ? 'border-cyan-400 bg-cyan-500/15 shadow-[0_0_16px_rgba(0,212,255,0.2)]'
                        : 'border-slate-700/80 bg-slate-950/60 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-cyan-300" />
                        <span className="font-display text-sm font-bold text-white">
                          Normal Mod
                        </span>
                      </div>
                      <span
                        className={`h-4 w-4 rounded-full border flex items-center justify-center ${
                          mode === 'normal'
                            ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                            : 'border-slate-600'
                        }`}
                      >
                        {mode === 'normal' && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      Dengeli gelişim. Günlük hedeflerini kendi temponda takip et, ceza görevi
                      olmadan 66 güne odaklan.
                    </p>
                  </button>

                  {/* Hard / Penalty Mode */}
                  <button
                    type="button"
                    onClick={() => setMode('hard')}
                    className={`w-full rounded border p-3.5 text-left transition-all ${
                      mode === 'hard'
                        ? 'border-red-400 bg-red-500/15 shadow-[0_0_18px_rgba(239,68,68,0.28)]'
                        : 'border-slate-700/80 bg-slate-950/60 hover:border-red-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Skull className="h-4 w-4 text-red-400" />
                        <span className="font-display text-sm font-bold text-white">
                          Ceza Bölgesi / Zor Mod
                        </span>
                        <span className="rounded bg-red-500/25 border border-red-400/50 px-1.5 py-0.5 font-mono-tech text-[9px] font-bold text-red-300 uppercase">
                          GERÇEK SİSTEM
                        </span>
                      </div>
                      <span
                        className={`h-4 w-4 rounded-full border flex items-center justify-center ${
                          mode === 'hard'
                            ? 'border-red-300 bg-red-400 text-slate-950'
                            : 'border-slate-600'
                        }`}
                      >
                        {mode === 'hard' && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      Gün bitmeden tüm görevler tamamlanmazsa kırmızı uyarı çıkar. Kaçırılan günün
                      ertesi günü <strong className="text-red-300">seri sıfırlanır</strong> ve
                      ekstra <strong className="text-red-300">Ceza Görevi</strong> atanır!
                    </p>
                  </button>
                </div>
              </SystemPanel>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3.5">
              <SystemPanel variant="cyan" innerClassName="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-cyan-300">
                    <Droplets className="h-4 w-4" />
                    <h2 className="font-display text-sm font-extrabold tracking-[0.12em] uppercase">
                      GÜNLÜK SU HEDEFİ
                    </h2>
                  </div>
                  <span className="font-mono-tech text-base font-bold text-cyan-200">
                    {(dailyWaterGoalMl / 1000).toFixed(1)} L
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Su tüketimi Durum Penceresindeki HP (Can) çubuğunu yeniler.
                </p>
                <input
                  type="range"
                  min={1500}
                  max={4500}
                  step={250}
                  value={dailyWaterGoalMl}
                  onChange={(e) => setDailyWaterGoalMl(Number(e.target.value))}
                  className="mt-3 w-full accent-cyan-400"
                />
                <div className="mt-1 flex justify-between font-mono-tech text-[10px] text-slate-500">
                  <span>1.5 L</span>
                  <span>2.5 L</span>
                  <span>3.5 L</span>
                  <span>4.5 L</span>
                </div>
              </SystemPanel>

              <SystemPanel variant="blue" innerClassName="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-orange-300">
                    <Flame className="h-4 w-4" />
                    <h2 className="font-display text-sm font-extrabold tracking-[0.12em] uppercase">
                      GÜNLÜK KALORİ HEDEFİ
                    </h2>
                  </div>
                  <span className="font-mono-tech text-base font-bold text-orange-200">
                    {dailyCalorieGoal} kcal
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Günlük enerji ve beslenme disiplin hedefin.
                </p>
                <input
                  type="range"
                  min={1400}
                  max={3600}
                  step={100}
                  value={dailyCalorieGoal}
                  onChange={(e) => setDailyCalorieGoal(Number(e.target.value))}
                  className="mt-3 w-full accent-blue-400"
                />
                <div className="mt-1 flex justify-between font-mono-tech text-[10px] text-slate-500">
                  <span>1400</span>
                  <span>2200</span>
                  <span>2900</span>
                  <span>3600 kcal</span>
                </div>
              </SystemPanel>

              <SystemPanel variant="purple" innerClassName="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-violet-300">
                    <Moon className="h-4 w-4" />
                    <h2 className="font-display text-sm font-extrabold tracking-[0.12em] uppercase">
                      GÜNLÜK UYKU HEDEFİ
                    </h2>
                  </div>
                  <span className="font-mono-tech text-base font-bold text-violet-200">
                    {dailySleepGoalHours} Saat
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Yeterli uyku HP yenilenmesi ve zihinsel toparlanma için kritiktir.
                </p>
                <input
                  type="range"
                  min={5.5}
                  max={9.5}
                  step={0.5}
                  value={dailySleepGoalHours}
                  onChange={(e) => setDailySleepGoalHours(Number(e.target.value))}
                  className="mt-3 w-full accent-violet-400"
                />
                <div className="mt-1 flex justify-between font-mono-tech text-[10px] text-slate-500">
                  <span>5.5s</span>
                  <span>7.5s</span>
                  <span>9.5s</span>
                </div>
              </SystemPanel>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <SystemPanel variant="cyan" innerClassName="p-3.5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-sm font-extrabold tracking-[0.12em] text-cyan-300 uppercase">
                      BAŞLANGIÇ GÜNLÜK GÖREVLERİ
                    </h2>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Her gün tekrarlanacak temel görevlerini seç (sonradan düzenleyebilirsin).
                    </p>
                  </div>
                  <span className="rounded border border-cyan-400/50 bg-cyan-500/15 px-2 py-0.5 font-mono-tech text-xs font-bold text-cyan-200">
                    {selectedKeys.length} Seçili
                  </span>
                </div>

                {/* Quick custom quest add */}
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={newQuestTitle}
                    onChange={(e) => setNewQuestTitle(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddCustomStarter()}
                    placeholder="Kendi görevini ekle..."
                    className="flex-1 rounded border border-cyan-500/35 bg-slate-950/85 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-300"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomStarter}
                    className="flex items-center gap-1 rounded border border-cyan-400/70 bg-cyan-500/20 px-3 py-2 font-display text-xs font-bold text-cyan-200 hover:bg-cyan-500/35 active:scale-95"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Ekle
                  </button>
                </div>
              </SystemPanel>

              <div className="max-h-[46vh] space-y-2 overflow-y-auto pr-1">
                {allTemplates.map((item) => {
                  const active = selectedKeys.includes(item.key);
                  const diff = DIFFICULTY_META[item.difficulty];
                  const stat = STAT_META[item.stat];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => toggleQuestKey(item.key)}
                      className={`w-full rounded border p-3 text-left transition-all ${
                        active
                          ? 'border-cyan-400/80 bg-cyan-950/45 shadow-[0_0_14px_rgba(0,212,255,0.16)]'
                          : 'border-slate-800 bg-slate-950/70 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-start gap-2.5">
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-xs border transition ${
                              active
                                ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                                : 'border-slate-600 bg-slate-900'
                            }`}
                          >
                            {active && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                          </span>
                          <div>
                            <p className="text-xs font-semibold text-white">{item.title}</p>
                            <p className="mt-0.5 text-[11px] text-slate-400">{item.description}</p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded-xs border px-1.5 py-0.5 font-mono-tech text-[9px] font-bold ${diff.badgeClass}`}
                              >
                                {item.difficulty}-RANK
                              </span>
                              <span
                                className={`rounded-xs border px-1.5 py-0.5 font-mono-tech text-[9px] font-bold ${stat.bgClass} ${stat.borderClass} ${stat.textClass}`}
                              >
                                {stat.code} · {stat.label}
                              </span>
                              <span className="font-mono-tech text-[10px] font-semibold text-cyan-300">
                                +{diff.xp} XP
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {selectedKeys.length === 0 && (
                <div className="flex items-center gap-2 rounded border border-amber-500/50 bg-amber-950/40 px-3 py-2 text-xs text-amber-200">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                  Devam etmek için en az 1 günlük görev seçmelisin.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Step Actions */}
        <div className="mt-5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setStep((s) => (s > 0 ? ((s - 1) as 0 | 1 | 2 | 3) : 0))}
            className="flex items-center justify-center gap-1 chamfer-sm border border-slate-700 bg-slate-900/80 px-4 py-3 font-display text-xs font-bold tracking-wider text-slate-300 uppercase active:scale-95"
          >
            <ChevronLeft className="h-4 w-4" />
            Geri
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : 3))}
              className="flex flex-1 items-center justify-center gap-1.5 chamfer-sm border border-cyan-300 bg-cyan-500/25 py-3 font-display text-xs font-extrabold tracking-[0.18em] text-cyan-100 uppercase shadow-[0_0_18px_rgba(0,212,255,0.3)] hover:bg-cyan-500/35 active:scale-95"
            >
              Devam Et
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={selectedKeys.length === 0}
              onClick={handleFinish}
              className="flex flex-1 items-center justify-center gap-1.5 chamfer-sm border border-violet-300 bg-gradient-to-r from-cyan-500/35 via-blue-500/35 to-violet-500/40 py-3 font-display text-xs font-extrabold tracking-[0.16em] text-white uppercase shadow-[0_0_22px_rgba(0,212,255,0.38)] disabled:opacity-40 active:scale-95"
            >
              <Sparkles className="h-4 w-4 text-cyan-200" />
              Uyanışı Başlat
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
