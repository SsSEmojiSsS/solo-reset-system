import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Droplets,
  Flame,
  Lock,
  Moon,
  Plane,
  Skull,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import { useSystem } from '../../context/SystemContext';
import { PHASES } from '../../data/presets';
import type { DayRecord, DayStatus } from '../../types/system';
import { TOTAL_DAYS, addDaysToDateStr } from '../../utils/gameLogic';
import { SystemPanel } from '../ui/SystemPanel';

export const Map66Screen: React.FC = () => {
  const { state, currentDayNumber, completedDaysCount } = useSystem();
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const statsSummary = useMemo(() => {
    const records = Object.values(state.dayRecords);
    const partial = records.filter((r) => r.status === 'partial').length;
    const missed = records.filter((r) => r.status === 'missed').length;
    const elapsed = Math.max(1, currentDayNumber);
    const successRate = Math.round((completedDaysCount / elapsed) * 100);
    const currentPhase =
      currentDayNumber <= 22 ? 1 : currentDayNumber <= 44 ? 2 : 3;

    return {
      partial,
      missed,
      remaining: Math.max(0, TOTAL_DAYS - currentDayNumber),
      successRate,
      currentPhase,
    };
  }, [state.dayRecords, currentDayNumber, completedDaysCount]);

  const getCellStatus = (dayNum: number): DayStatus => {
    if (dayNum > currentDayNumber) return 'locked';
    const rec = state.dayRecords[dayNum];
    if (rec?.wasTravelDay || rec?.status === 'expedition') return 'expedition';
    if (rec) return rec.status;
    return dayNum === currentDayNumber
      ? state.travelMode.enabled
        ? 'expedition'
        : 'active'
      : 'missed';
  };

  const selectedRecord: DayRecord | null = selectedDay
    ? state.dayRecords[selectedDay] || {
        dayNumber: selectedDay,
        date: addDaysToDateStr(state.profile.startDate, selectedDay - 1),
        status: getCellStatus(selectedDay),
        completedQuestIds: [],
        totalQuestCount: state.quests.length,
        xpEarned: 0,
        waterMl: 0,
        caloriesKcal: 0,
        sleepHours: 0,
        focusMinutes: 0,
        penaltyTriggered: false,
        penaltyCleared: false,
      }
    : null;

  const statusLabels: Record<DayStatus, { text: string; color: string }> = {
    completed: { text: 'TAMAMLANDI', color: 'text-cyan-300' },
    expedition: { text: 'SEFER GÜNÜ (SERİ KORUNDU)', color: 'text-teal-300' },
    partial: { text: 'YARIM KALDI', color: 'text-amber-300' },
    missed: { text: 'KAÇIRILDI', color: 'text-red-400' },
    active: { text: 'AKTİF ZİNDAN', color: 'text-white' },
    locked: { text: 'KİLİTLİ', color: 'text-slate-500' },
  };

  return (
    <div className="space-y-4 pb-6">
      {/* HEADER */}
      <SystemPanel variant="cyan" innerClassName="p-3.5 scanlines">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-mono-tech text-[10px] tracking-[0.18em] text-cyan-400 uppercase">
              [ 66 GÜNLÜK UYANIŞ HARİTASI ]
            </p>
            <h1 className="font-display text-base font-black tracking-[0.08em] text-white uppercase">
              ZİNDAN İLERLEME MATRİSİ
            </h1>
          </div>
          <span className="rounded-xs border border-violet-400/60 bg-violet-500/20 px-2.5 py-1 font-display text-[11px] font-black text-violet-200">
            FAZ {statsSummary.currentPhase} / 3
          </span>
        </div>

        {/* Summary KPI grid */}
        <div className="mt-3 grid grid-cols-4 gap-2">
          <div className="rounded border border-cyan-500/30 bg-slate-950/75 p-2 text-center">
            <div className="font-mono-tech text-base font-bold text-cyan-300">
              {completedDaysCount}
            </div>
            <div className="text-[9px] font-semibold tracking-wider text-slate-400 uppercase">
              Tamamlanan
            </div>
          </div>
          <div className="rounded border border-blue-500/30 bg-slate-950/75 p-2 text-center">
            <div className="font-mono-tech text-base font-bold text-blue-300">
              %{statsSummary.successRate}
            </div>
            <div className="text-[9px] font-semibold tracking-wider text-slate-400 uppercase">
              Başarı
            </div>
          </div>
          <div className="rounded border border-violet-500/30 bg-slate-950/75 p-2 text-center">
            <div className="font-mono-tech text-base font-bold text-violet-300">
              {statsSummary.remaining}
            </div>
            <div className="text-[9px] font-semibold tracking-wider text-slate-400 uppercase">
              Kalan Gün
            </div>
          </div>
          <div className="rounded border border-orange-500/30 bg-slate-950/75 p-2 text-center">
            <div className="font-mono-tech text-base font-bold text-orange-300">
              {state.profile.bestStreak}
            </div>
            <div className="text-[9px] font-semibold tracking-wider text-slate-400 uppercase">
              En İyi Seri
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-[10px] text-slate-300">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs bg-cyan-400 shadow-[0_0_8px_#00d4ff]" />
            Tamamlandı
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs border border-teal-300 bg-teal-400/40 shadow-[0_0_8px_#2dd4bf]" />
            Sefer Günü
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs bg-amber-400 shadow-[0_0_6px_#f59e0b]" />
            Yarım
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs bg-red-500 shadow-[0_0_6px_#ef4444]" />
            Kaçırıldı
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs border border-slate-600 bg-slate-900" />
            Kilitli
          </span>
        </div>
      </SystemPanel>

      {/* 3 PHASES DUNGEON GRIDS */}
      {PHASES.map((phase) => {
        const days = Array.from(
          { length: phase.endDay - phase.startDay + 1 },
          (_, i) => phase.startDay + i
        );
        const phaseCompletedCount = days.filter((d) => getCellStatus(d) === 'completed').length;
        const isUnlockedPhase = currentDayNumber >= phase.startDay;

        return (
          <SystemPanel
            key={phase.id}
            variant={phase.accent}
            innerClassName={`p-3.5 ${!isUnlockedPhase ? 'opacity-75' : ''}`}
          >
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-xs font-black tracking-[0.14em] text-white uppercase">
                  {phase.title}
                </h2>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Gün {phase.startDay}–{phase.endDay} · {phase.subtitle}
                </p>
              </div>
              <div className="text-right">
                <span className="inline-block rounded-xs border border-white/15 bg-black/35 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-slate-200">
                  {phaseCompletedCount}/22
                </span>
                <p className="mt-0.5 font-mono-tech text-[9px] text-slate-400">
                  {phase.rankRange}
                </p>
              </div>
            </div>

            {/* 6-column dungeon grid */}
            <div className="grid grid-cols-6 gap-1.5">
              {days.map((dayNum) => {
                const status = getCellStatus(dayNum);
                const isToday = dayNum === currentDayNumber;
                const isLocked = status === 'locked';

                let cellStyle =
                  'border-slate-800 bg-slate-950/80 text-slate-600 cursor-not-allowed';

                if (status === 'expedition') {
                  cellStyle = `border-teal-300 bg-teal-500/25 text-teal-100 shadow-[0_0_12px_rgba(45,212,191,0.5)] ${
                    isToday ? 'ring-2 ring-teal-200/80 animate-pulse-soft' : ''
                  }`;
                } else if (status === 'completed') {
                  cellStyle =
                    phase.id === 3
                      ? 'border-violet-300 bg-violet-500/35 text-white shadow-[0_0_12px_rgba(139,92,246,0.55)]'
                      : 'border-cyan-300 bg-cyan-500/30 text-white shadow-[0_0_12px_rgba(0,212,255,0.5)]';
                } else if (status === 'partial') {
                  cellStyle =
                    'border-amber-400/80 bg-amber-500/25 text-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.3)]';
                } else if (status === 'missed') {
                  cellStyle =
                    'border-red-500/80 bg-red-600/25 text-red-200 shadow-[0_0_10px_rgba(239,68,68,0.3)]';
                } else if (isToday) {
                  cellStyle =
                    'border-cyan-300 bg-cyan-500/15 text-cyan-100 ring-2 ring-cyan-300/70 shadow-[0_0_16px_rgba(0,212,255,0.5)] animate-pulse-soft';
                }

                return (
                  <button
                    key={dayNum}
                    type="button"
                    disabled={isLocked}
                    onClick={() => !isLocked && setSelectedDay(dayNum)}
                    aria-label={`Gün ${dayNum} durumu: ${statusLabels[status].text}`}
                    className={`relative flex h-11 flex-col items-center justify-center rounded-xs border font-mono-tech text-xs font-bold transition-transform active:scale-95 ${cellStyle}`}
                  >
                    <span>{dayNum}</span>
                    {isLocked ? (
                      <Lock className="mt-0.5 h-2.5 w-2.5 opacity-55" />
                    ) : status === 'expedition' ? (
                      <Compass className="mt-0.5 h-2.5 w-2.5 text-teal-200" />
                    ) : status === 'completed' ? (
                      <CheckCircle2 className="mt-0.5 h-2.5 w-2.5 text-cyan-200" />
                    ) : isToday ? (
                      <span className="mt-0.5 text-[8px] font-display tracking-wider text-cyan-200">
                        BUGÜN
                      </span>
                    ) : status === 'missed' ? (
                      <Skull className="mt-0.5 h-2.5 w-2.5 text-red-300" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </SystemPanel>
        );
      })}

      {/* DAY DETAIL MODAL */}
      {selectedRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[355px] animate-system-boot">
            <SystemPanel
              variant={
                selectedRecord.status === 'missed'
                  ? 'crimson'
                  : selectedRecord.status === 'partial'
                  ? 'amber'
                  : 'cyan'
              }
              innerClassName="p-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-mono-tech text-[10px] tracking-[0.18em] text-cyan-400 uppercase">
                    ZİNDAN KAYDI // {selectedRecord.date}
                  </span>
                  <h3 className="font-display text-base font-black text-white">
                    GÜN {selectedRecord.dayNumber} / {TOTAL_DAYS}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDay(null)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                  aria-label="Kapat"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 flex items-center justify-between rounded border border-white/10 bg-black/40 px-3 py-2">
                <span className="text-xs text-slate-400">Durum</span>
                <span
                  className={`font-display text-xs font-extrabold tracking-wider ${
                    statusLabels[getCellStatus(selectedRecord.dayNumber)].color
                  }`}
                >
                  {statusLabels[getCellStatus(selectedRecord.dayNumber)].text}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded border border-white/10 bg-slate-950/75 p-2.5">
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                    <Sparkles className="h-3 w-3 text-cyan-400" />
                    Tamamlanan Görev
                  </div>
                  <div className="mt-1 font-mono-tech text-sm font-bold text-white">
                    {selectedRecord.completedQuestIds.length} / {selectedRecord.totalQuestCount}
                  </div>
                </div>

                <div className="rounded border border-white/10 bg-slate-950/75 p-2.5">
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                    <Sparkles className="h-3 w-3 text-violet-400" />
                    Kazanılan XP
                  </div>
                  <div className="mt-1 font-mono-tech text-sm font-bold text-cyan-300">
                    +{selectedRecord.xpEarned} XP
                  </div>
                </div>

                <div className="rounded border border-white/10 bg-slate-950/75 p-2.5">
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                    <Droplets className="h-3 w-3 text-cyan-300" />
                    Su Tüketimi
                  </div>
                  <div className="mt-1 font-mono-tech text-sm font-bold text-white">
                    {selectedRecord.waterMl} ml
                  </div>
                </div>

                <div className="rounded border border-white/10 bg-slate-950/75 p-2.5">
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                    <Flame className="h-3 w-3 text-orange-400" />
                    Kalori
                  </div>
                  <div className="mt-1 font-mono-tech text-sm font-bold text-white">
                    {selectedRecord.caloriesKcal} kcal
                  </div>
                </div>

                <div className="rounded border border-white/10 bg-slate-950/75 p-2.5">
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                    <Moon className="h-3 w-3 text-violet-300" />
                    Uyku
                  </div>
                  <div className="mt-1 font-mono-tech text-sm font-bold text-white">
                    {selectedRecord.sleepHours} saat
                  </div>
                </div>

                <div className="rounded border border-white/10 bg-slate-950/75 p-2.5">
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                    <Timer className="h-3 w-3 text-blue-300" />
                    Odaklanma
                  </div>
                  <div className="mt-1 font-mono-tech text-sm font-bold text-white">
                    {selectedRecord.focusMinutes} dk
                  </div>
                </div>
              </div>

              {(selectedRecord.wasTravelDay || selectedRecord.status === 'expedition') && (
                <div className="mt-3 flex items-start gap-2 rounded border border-teal-400/60 bg-teal-950/50 px-3 py-2 text-[11px] text-teal-100">
                  <Plane className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-300" />
                  <span>
                    <strong className="font-display text-teal-200">SEFER GÜNÜ:</strong> Seyahat
                    Protokolü sayesinde seri korundu ve Ceza Bölgesi kalkanı devredeydi.
                  </span>
                </div>
              )}

              {selectedRecord.penaltyTriggered && (
                <div className="mt-3 rounded border border-red-500/60 bg-red-950/50 px-3 py-2 text-[11px] text-red-200">
                  <span className="font-display font-bold text-red-400">[ CEZA ] </span>
                  Bu gün Ceza Bölgesi tetiklendi ({selectedRecord.penaltyCleared ? 'Temizlendi' : 'Bekliyor'}).
                </div>
              )}

              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                className="mt-4 w-full chamfer-sm border border-cyan-400/70 bg-cyan-500/20 py-2 font-display text-xs font-extrabold tracking-[0.18em] text-cyan-100 uppercase"
              >
                [ KAPAT ]
              </button>
            </SystemPanel>
          </div>
        </div>
      )}
    </div>
  );
};
