import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Edit3,
  Flame,
  Plane,
  Plus,
  ShieldCheck,
  Skull,
  Sparkles,
  Swords,
  Trash2,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { useSystem } from '../../context/SystemContext';
import { DIFFICULTY_META, STAT_META } from '../../data/presets';
import type { DifficultyRank, Quest, StatKey } from '../../types/system';
import { TOTAL_DAYS, getXpForNextLevel } from '../../utils/gameLogic';
import { DungeonToolsPanel } from '../dungeon/DungeonToolsPanel';
import { HolographicBar } from '../ui/HolographicBar';
import { SystemPanel } from '../ui/SystemPanel';

const DIFFICULTIES: DifficultyRank[] = ['E', 'D', 'C', 'B', 'A', 'S'];
const STAT_KEYS: StatKey[] = ['STR', 'AGI', 'VIT', 'INT', 'PER'];

function getTimeLeftToday(): string {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const diffSec = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
  const h = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const s = String(diffSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export const QuestsScreen: React.FC = () => {
  const {
    state,
    currentDayNumber,
    todayRecord,
    hunterRankInfo,
    toggleQuestCompletion,
    addQuest,
    updateQuest,
    deleteQuest,
    openTravelModal,
    disableTravelMode,
  } = useSystem();

  const { profile, quests, penaltyQuests, travelMode } = state;
  const isTravelActive = travelMode.enabled;

  // Sub-tab inside Görevler: Daily Quests vs. Zindan Araçları
  const [subTab, setSubTab] = useState<'quests' | 'tools'>('quests');

  // Collapsible paused routines state
  const [pausedOpen, setPausedOpen] = useState(false);

  // Countdown to midnight for Hard Mode warning strip
  const [timeLeft, setTimeLeft] = useState<string>(() => getTimeLeftToday());
  useEffect(() => {
    const id = window.setInterval(() => setTimeLeft(getTimeLeftToday()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Quest Add/Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingQuest, setEditingQuest] = useState<Quest | null>(null);
  const [qTitle, setQTitle] = useState('');
  const [qDesc, setQDesc] = useState('');
  const [qDiff, setQDiff] = useState<DifficultyRank>('C');
  const [qStat, setQStat] = useState<StatKey>('STR');
  const [qPauseOnTravel, setQPauseOnTravel] = useState(false);

  const completedSet = useMemo(
    () => new Set(todayRecord.completedQuestIds),
    [todayRecord.completedQuestIds]
  );

  const activeQuests = useMemo(
    () => (isTravelActive ? quests.filter((q) => !q.pauseOnTravel) : quests),
    [quests, isTravelActive]
  );

  const pausedQuests = useMemo(
    () => (isTravelActive ? quests.filter((q) => q.pauseOnTravel) : []),
    [quests, isTravelActive]
  );

  const completedRegularCount = useMemo(
    () => activeQuests.filter((q) => completedSet.has(q.id)).length,
    [activeQuests, completedSet]
  );

  const completionPct = useMemo(
    () =>
      activeQuests.length > 0
        ? Math.round((completedRegularCount / activeQuests.length) * 100)
        : 0,
    [activeQuests.length, completedRegularCount]
  );

  const allRegularCompleted =
    activeQuests.length > 0 && completedRegularCount >= activeQuests.length;

  const activePenaltyQuests = useMemo(
    () => penaltyQuests.filter((pq) => !completedSet.has(pq.id)),
    [penaltyQuests, completedSet]
  );

  const xpNeeded = getXpForNextLevel(profile.level);

  const openAddModal = () => {
    setEditingQuest(null);
    setQTitle('');
    setQDesc('');
    setQDiff('C');
    setQStat('STR');
    setQPauseOnTravel(false);
    setModalOpen(true);
  };

  const openEditModal = (q: Quest) => {
    setEditingQuest(q);
    setQTitle(q.title);
    setQDesc(q.description || '');
    setQDiff(q.difficulty);
    setQStat(q.stat);
    setQPauseOnTravel(Boolean(q.pauseOnTravel));
    setModalOpen(true);
  };

  const handleSaveQuest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qTitle.trim()) return;
    if (editingQuest) {
      updateQuest(editingQuest.id, {
        title: qTitle,
        description: qDesc,
        difficulty: qDiff,
        stat: qStat,
        pauseOnTravel: qPauseOnTravel,
      });
    } else {
      addQuest({
        title: qTitle,
        description: qDesc,
        difficulty: qDiff,
        stat: qStat,
        pauseOnTravel: qPauseOnTravel,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-4 pb-6">
      {/* TRAVEL PROTOCOL ACTIVE HOLOGRAPHIC BANNER */}
      {isTravelActive && (
        <div className="chamfer-sm border border-teal-300/80 bg-gradient-to-r from-teal-950/80 via-cyan-950/75 to-teal-950/80 px-3.5 py-2.5 shadow-[0_0_20px_rgba(45,212,191,0.3)] animate-system-boot">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <Compass className="mt-0.5 h-4 w-4 shrink-0 text-teal-300 animate-pulse" />
              <div>
                <p className="font-display text-[11px] font-black leading-snug tracking-[0.1em] text-teal-200 glow-text-cyan uppercase">
                  [ ! ] SEYAHAT PROTOKOLÜ AKTİF — Seri Koruması &amp; Ceza Kalkanı Devrede
                </p>
                {travelMode.returnDate && (
                  <p className="mt-0.5 font-mono-tech text-[10px] text-teal-300/85">
                    Planlanan Dönüş: {travelMode.returnDate}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={disableTravelMode}
              className="shrink-0 rounded border border-teal-400/60 bg-teal-500/20 px-2 py-0.5 font-display text-[10px] font-bold tracking-wider text-teal-100 uppercase hover:bg-teal-500/35 active:scale-95"
            >
              Kapat
            </button>
          </div>
        </div>
      )}

      {/* TOP PLAYER HUD */}
      <SystemPanel
        variant={hunterRankInfo.isMonarch ? 'purple' : 'cyan'}
        innerClassName="p-3.5 scanlines"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-xs border border-cyan-400/60 bg-cyan-500/15 px-2 py-0.5 font-mono-tech text-[11px] font-bold text-cyan-200">
                GÜN {currentDayNumber} / {TOTAL_DAYS}
              </span>
              <span className="inline-flex items-center gap-1 rounded-xs border border-orange-400/50 bg-orange-500/15 px-2 py-0.5 font-mono-tech text-[11px] font-bold text-orange-300">
                <Flame className="h-3 w-3 text-orange-400" />
                {profile.streak} GÜN SERİ
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-display text-2xl font-black tracking-tight text-white">
                LV.{profile.level}
              </span>
              <span className="truncate text-xs font-medium text-slate-300">{profile.name}</span>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <span
              className={`rounded-xs border px-2.5 py-1 font-display text-[11px] font-black tracking-[0.14em] uppercase ${hunterRankInfo.badgeStyle}`}
            >
              {hunterRankInfo.rank}
            </span>
            <span className="font-mono-tech text-[10px] text-slate-400">
              {isTravelActive
                ? 'SEFER MODU'
                : profile.mode === 'hard'
                ? 'CEZA MODU AKTİF'
                : 'NORMAL MOD'}
            </span>
          </div>
        </div>

        <div className="mt-3">
          <HolographicBar
            label="DENEYİM PUANI (XP)"
            current={profile.xp}
            max={xpNeeded}
            unit="XP"
            color={hunterRankInfo.isMonarch ? 'purple' : 'cyan'}
          />
        </div>

        {/* Quick Seyahat Modu Toggle Strip */}
        <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5">
          <div className="flex items-center gap-2">
            <Plane
              className={`h-3.5 w-3.5 ${isTravelActive ? 'text-teal-300' : 'text-slate-400'}`}
            />
            <span className="font-display text-[11px] font-bold tracking-[0.1em] text-slate-200 uppercase">
              Seyahat Modu
            </span>
            {isTravelActive && (
              <span className="rounded-xs border border-teal-400/60 bg-teal-500/20 px-1.5 py-0.5 font-mono-tech text-[9px] font-bold text-teal-200 uppercase">
                AÇIK
              </span>
            )}
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isTravelActive}
            aria-label="Seyahat Modu"
            onClick={() => (isTravelActive ? disableTravelMode() : openTravelModal())}
            className={`relative inline-flex h-5 w-10 items-center rounded-full border transition-all ${
              isTravelActive
                ? 'border-teal-300 bg-teal-500/40 shadow-[0_0_10px_rgba(45,212,191,0.5)]'
                : 'border-slate-600 bg-slate-900'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 rounded-full transition-transform ${
                isTravelActive
                  ? 'translate-x-5 bg-teal-200 shadow-[0_0_8px_#2dd4bf]'
                  : 'translate-x-0.5 bg-slate-400'
              }`}
            />
          </button>
        </div>
      </SystemPanel>

      {/* SUB-TAB SWITCHER: GÜNLÜK GÖREVLER vs ZİNDAN ARAÇLARI */}
      <div className="grid grid-cols-2 gap-2 rounded border border-cyan-500/25 bg-[#050d1e]/90 p-1">
        <button
          type="button"
          onClick={() => setSubTab('quests')}
          className={`flex items-center justify-center gap-1.5 rounded-xs py-2 font-display text-[11px] font-extrabold tracking-[0.12em] uppercase transition ${
            subTab === 'quests'
              ? 'border border-cyan-400/70 bg-cyan-500/20 text-cyan-100 shadow-[0_0_12px_rgba(0,212,255,0.25)]'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Swords className="h-3.5 w-3.5" />
          Günlük Görevler
        </button>
        <button
          type="button"
          onClick={() => setSubTab('tools')}
          className={`flex items-center justify-center gap-1.5 rounded-xs py-2 font-display text-[11px] font-extrabold tracking-[0.12em] uppercase transition ${
            subTab === 'tools'
              ? 'border border-violet-400/75 bg-violet-500/25 text-violet-100 shadow-[0_0_12px_rgba(139,92,246,0.3)]'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Wrench className="h-3.5 w-3.5" />
          Zindan Araçları
        </button>
      </div>

      {subTab === 'tools' ? (
        <DungeonToolsPanel />
      ) : (
        <>
          {/* HARD MODE PENALTY WARNING / STATUS BANNER (Shielded when Travel Mode is Active!) */}
      {!isTravelActive && profile.mode === 'hard' && activePenaltyQuests.length > 0 ? (
        <SystemPanel variant="crimson" innerClassName="p-3">
          <div className="flex items-start gap-2.5">
            <Skull className="mt-0.5 h-5 w-5 shrink-0 text-red-400 animate-pulse" />
            <div className="flex-1">
              <p className="font-display text-xs font-black tracking-[0.16em] text-red-300 glow-text-red uppercase">
                [ ! ] CEZA BÖLGESİ AKTİF
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-red-100/90">
                Önceki gün kaçırıldı. Serin sıfırlandı! Aşağıdaki kırmızı Ceza Görevini gün
                bitmeden tamamla.
              </p>
            </div>
          </div>
        </SystemPanel>
      ) : !isTravelActive && profile.mode === 'hard' && !allRegularCompleted ? (
        <div className="chamfer-sm border border-red-500/70 bg-red-950/55 px-3.5 py-2.5 shadow-[0_0_16px_rgba(239,68,68,0.25)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-400 animate-pulse" />
              <span className="font-display text-[11px] font-extrabold tracking-[0.12em] text-red-300 uppercase">
                CEZA BÖLGESİ UYARISI
              </span>
            </div>
            <span className="inline-flex items-center gap-1 rounded bg-red-500/20 px-1.5 py-0.5 font-mono-tech text-[11px] font-bold text-red-200">
              <Clock className="h-3 w-3" />
              {timeLeft}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-red-100/85">
            Gün bitmeden tüm görevler tamamlanmazsa yarın serin sıfırlanır ve Ceza Görevi atanır.
          </p>
        </div>
      ) : allRegularCompleted ? (
        <div className="chamfer-sm border border-cyan-400/70 bg-cyan-950/45 px-3.5 py-2.5 shadow-[0_0_16px_rgba(0,212,255,0.2)]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-cyan-300" />
            <span className="font-display text-xs font-extrabold tracking-[0.14em] text-cyan-200 uppercase glow-text-cyan">
              {isTravelActive
                ? `GÜN ${currentDayNumber} SEFER GÖREVLERİ TAMAMLANDI!`
                : `GÜN ${currentDayNumber} GÖREVLERİ TAMAMLANDI — GÜVENDESİN`}
            </span>
          </div>
        </div>
      ) : null}

      {/* PENALTY QUEST LIST (IF TRIGGERED) */}
      {penaltyQuests.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="font-display text-xs font-black tracking-[0.16em] text-red-400 glow-text-red uppercase">
              [ ! ] CEZA GÖREVLERİ
            </h2>
            <span className="font-mono-tech text-[10px] font-bold text-red-300">
              {penaltyQuests.filter((q) => completedSet.has(q.id)).length} / {penaltyQuests.length}
            </span>
          </div>

          {penaltyQuests.map((pq) => {
            const done = completedSet.has(pq.id);
            const stat = STAT_META[pq.stat];
            return (
              <SystemPanel
                key={pq.id}
                variant={done ? 'cyan' : 'crimson'}
                innerClassName="p-3"
                showCorners={false}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggleQuestCompletion(pq.id)}
                    aria-label="Ceza görevini tamamla"
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-xs border-2 transition-all active:scale-90 ${
                      done
                        ? 'border-cyan-300 bg-cyan-400 text-slate-950 shadow-[0_0_12px_rgba(0,212,255,0.7)]'
                        : 'border-red-400 bg-red-950/70 hover:bg-red-500/20'
                    }`}
                  >
                    {done && <Check className="h-4 w-4 stroke-[3]" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs font-bold leading-snug ${
                        done ? 'text-slate-400 line-through' : 'text-red-100'
                      }`}
                    >
                      {pq.title}
                    </p>
                    {pq.description && (
                      <p className="mt-0.5 text-[11px] text-red-200/75">{pq.description}</p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-xs border border-red-400/70 bg-red-500/25 px-1.5 py-0.5 font-mono-tech text-[9px] font-bold text-red-200">
                        CEZA · {pq.difficulty}-RANK
                      </span>
                      <span
                        className={`rounded-xs border px-1.5 py-0.5 font-mono-tech text-[9px] font-bold ${stat.bgClass} ${stat.borderClass} ${stat.textClass}`}
                      >
                        {stat.code} ({stat.label})
                      </span>
                      <span className="font-mono-tech text-[10px] font-bold text-amber-300">
                        +{pq.xpReward} XP
                      </span>
                    </div>
                  </div>
                </div>
              </SystemPanel>
            );
          })}
        </div>
      )}

      {/* DAILY QUESTS HEADER */}
      <div>
        <div className="mb-2.5 flex items-center justify-between gap-2 px-0.5">
          <div>
            <p className="font-mono-tech text-[10px] tracking-[0.18em] text-cyan-400 uppercase">
              [ GÜNLÜK GÖREV ]
            </p>
            <h1 className="font-display text-[15px] font-black tracking-[0.08em] text-white uppercase">
              GÜÇLENMEYE HAZIRLIK
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="whitespace-nowrap rounded-xs border border-cyan-500/40 bg-slate-900/90 px-2 py-1 font-mono-tech text-[11px] font-bold text-cyan-200">
              {completedRegularCount}/{activeQuests.length} · %{completionPct}
            </span>
            <button
              type="button"
              onClick={openAddModal}
              className="flex items-center gap-1 chamfer-sm border border-cyan-400 bg-cyan-500/20 px-2.5 py-1.5 font-display text-[11px] font-extrabold tracking-wider text-cyan-100 uppercase shadow-[0_0_12px_rgba(0,212,255,0.25)] hover:bg-cyan-500/35 active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
              Ekle
            </button>
          </div>
        </div>

        {/* QUEST LIST */}
        {activeQuests.length === 0 ? (
          <SystemPanel variant="blue" innerClassName="p-6 text-center">
            <Sparkles className="mx-auto h-7 w-7 text-cyan-400/70" />
            <p className="mt-2 font-display text-sm font-bold text-white">
              {isTravelActive
                ? 'Seyahat sırasında aktif görev kalmadı'
                : 'Henüz günlük görev tanımlanmadı'}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {isTravelActive
                ? 'Tüm ev/salon rutinlerin duraklatıldı. İstersen yeni bir sefer görevi ekleyebilirsin.'
                : 'İlk görevini ekleyerek XP ve stat puanı kazanmaya başla.'}
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="mt-3 chamfer-sm border border-cyan-400 bg-cyan-500/20 px-4 py-2 font-display text-xs font-bold tracking-wider text-cyan-200 uppercase"
            >
              + Yeni Görev Ekle
            </button>
          </SystemPanel>
        ) : (
          <div className="space-y-2.5">
            {activeQuests.map((quest) => {
              const done = completedSet.has(quest.id);
              const diff = DIFFICULTY_META[quest.difficulty];
              const stat = STAT_META[quest.stat];

              return (
                <div
                  key={quest.id}
                  className={`chamfer-md border p-3 transition-all ${
                    done
                      ? 'border-cyan-400/50 bg-cyan-950/25 shadow-[0_0_14px_rgba(0,212,255,0.12)]'
                      : quest.isExpedition
                      ? 'border-teal-400/55 bg-teal-950/25 hover:border-teal-300/80 shadow-[0_0_12px_rgba(45,212,191,0.12)]'
                      : 'border-cyan-500/30 bg-[#071126]/90 hover:border-cyan-400/60'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {/* Complete toggle button */}
                    <button
                      type="button"
                      onClick={() => toggleQuestCompletion(quest.id)}
                      aria-label={`${quest.title} görevini tamamla`}
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-xs border-2 transition-all active:scale-90 ${
                        done
                          ? 'border-cyan-300 bg-cyan-400 text-slate-950 shadow-[0_0_12px_rgba(0,212,255,0.7)]'
                          : quest.isExpedition
                          ? 'border-teal-400 bg-slate-950/90 hover:border-teal-200'
                          : 'border-cyan-500/70 bg-slate-950/90 hover:border-cyan-300'
                      }`}
                    >
                      {done && <Check className="h-4 w-4 stroke-[3]" />}
                    </button>

                    {/* Quest info */}
                    <div
                      className="min-w-0 flex-1 cursor-pointer"
                      onClick={() => toggleQuestCompletion(quest.id)}
                    >
                      <p
                        className={`text-[13px] font-semibold leading-snug transition ${
                          done ? 'text-slate-400 line-through' : 'text-slate-100'
                        }`}
                      >
                        {quest.title}
                      </p>
                      {quest.description && (
                        <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
                          {quest.description}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {quest.isUrgent && (
                          <span className="inline-flex items-center gap-0.5 rounded-xs border border-fuchsia-400/80 bg-fuchsia-500/25 px-1.5 py-0.5 font-mono-tech text-[9px] font-bold text-fuchsia-200 uppercase">
                            <Zap className="h-2.5 w-2.5" />
                            ACİL GÖREV
                          </span>
                        )}
                        {quest.isExpedition && (
                          <span className="inline-flex items-center gap-1 rounded-xs border border-teal-300/75 bg-teal-500/20 px-1.5 py-0.5 font-mono-tech text-[9px] font-bold text-teal-200 uppercase">
                            <Compass className="h-2.5 w-2.5" />
                            SEFER GÖREVİ
                          </span>
                        )}
                        <span
                          className={`rounded-xs border px-1.5 py-0.5 font-mono-tech text-[9px] font-bold ${diff.badgeClass}`}
                        >
                          {quest.difficulty}-RANK
                        </span>
                        <span
                          className={`rounded-xs border px-1.5 py-0.5 font-mono-tech text-[9px] font-bold ${stat.bgClass} ${stat.borderClass} ${stat.textClass}`}
                        >
                          {stat.code} · {stat.label}
                        </span>
                        <span className="font-mono-tech text-[10px] font-bold text-cyan-300">
                          +{quest.xpReward} XP
                        </span>
                        {!isTravelActive && quest.pauseOnTravel && (
                          <span className="inline-flex items-center gap-0.5 rounded-xs border border-slate-600/80 bg-slate-900/80 px-1.5 py-0.5 font-mono-tech text-[9px] text-slate-400">
                            <Plane className="h-2.5 w-2.5" />
                            Seyahatte Duraklar
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Edit / Delete actions */}
                    <div className="flex shrink-0 flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(quest)}
                        aria-label="Görevi düzenle"
                        className="rounded p-1.5 text-slate-400 hover:bg-cyan-500/15 hover:text-cyan-200"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteQuest(quest.id)}
                        aria-label="Görevi sil"
                        className="rounded p-1.5 text-slate-500 hover:bg-red-500/15 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* COLLAPSIBLE PAUSED ROUTINES SECTION (WHEN TRAVEL MODE IS ACTIVE) */}
        {isTravelActive && pausedQuests.length > 0 && (
          <div className="mt-3 rounded border border-slate-700/70 bg-slate-950/65">
            <button
              type="button"
              onClick={() => setPausedOpen((o) => !o)}
              className="flex w-full items-center justify-between px-3 py-2.5 text-left"
            >
              <div className="flex items-center gap-2">
                <Plane className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-display text-xs font-bold tracking-wider text-slate-300 uppercase">
                  Duraklatılan Rutinler ({pausedQuests.length})
                </span>
              </div>
              {pausedOpen ? (
                <ChevronUp className="h-4 w-4 text-slate-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              )}
            </button>

            {pausedOpen && (
              <div className="space-y-2 border-t border-slate-800/80 px-3 py-2.5">
                {pausedQuests.map((pq) => {
                  const diff = DIFFICULTY_META[pq.difficulty];
                  const stat = STAT_META[pq.stat];
                  return (
                    <div
                      key={pq.id}
                      className="rounded border border-slate-800 bg-slate-900/50 p-2.5 opacity-60"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-300">{pq.title}</p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <span className="rounded-xs border border-teal-500/40 bg-teal-950/50 px-1.5 py-0.5 font-mono-tech text-[9px] font-bold text-teal-300">
                              DURAKLATILDI
                            </span>
                            <span
                              className={`rounded-xs border px-1.5 py-0.5 font-mono-tech text-[9px] font-bold ${diff.badgeClass}`}
                            >
                              {pq.difficulty}-RANK
                            </span>
                            <span
                              className={`rounded-xs border px-1.5 py-0.5 font-mono-tech text-[9px] font-bold ${stat.bgClass} ${stat.borderClass} ${stat.textClass}`}
                            >
                              {stat.code}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => openEditModal(pq)}
                          aria-label="Duraklatılan görevi düzenle"
                          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-cyan-200"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
        </>
      )}

      {/* ADD / EDIT QUEST MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[375px] animate-system-boot">
            <SystemPanel variant="cyan" innerClassName="p-4">
              <div className="flex items-center justify-between">
                <span className="font-display text-xs font-black tracking-[0.18em] text-cyan-300 uppercase glow-text-cyan">
                  {editingQuest ? '[ ! ] GÖREVİ DÜZENLE' : '[ ! ] YENİ GÖREV EKLE'}
                </span>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                  aria-label="Kapat"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveQuest} className="mt-3.5 space-y-3">
                <div>
                  <label className="block font-display text-[11px] font-bold tracking-wider text-slate-300 uppercase">
                    Görev Başlığı
                  </label>
                  <input
                    type="text"
                    required
                    value={qTitle}
                    onChange={(e) => setQTitle(e.target.value)}
                    placeholder="Örn: 60 Şınav & 60 Mekik"
                    maxLength={70}
                    className="mt-1 w-full rounded border border-cyan-500/40 bg-slate-950/90 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-300"
                  />
                </div>

                <div>
                  <label className="block font-display text-[11px] font-bold tracking-wider text-slate-300 uppercase">
                    Açıklama (Opsiyonel)
                  </label>
                  <input
                    type="text"
                    value={qDesc}
                    onChange={(e) => setQDesc(e.target.value)}
                    placeholder="Kısa hedef veya not..."
                    maxLength={100}
                    className="mt-1 w-full rounded border border-slate-700 bg-slate-950/90 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-300"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="font-display text-[11px] font-bold tracking-wider text-slate-300 uppercase">
                      Zorluk Derecesi
                    </label>
                    <span className="font-mono-tech text-[11px] font-bold text-cyan-300">
                      Ödül: +{DIFFICULTY_META[qDiff].xp} XP
                    </span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-6 gap-1.5">
                    {DIFFICULTIES.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setQDiff(d)}
                        className={`rounded-xs border py-1.5 font-display text-xs font-black transition ${
                          qDiff === d
                            ? 'border-cyan-300 bg-cyan-500/30 text-white shadow-[0_0_10px_rgba(0,212,255,0.4)]'
                            : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-500'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-display text-[11px] font-bold tracking-wider text-slate-300 uppercase">
                    Bağlı Stat
                  </label>
                  <div className="mt-1.5 grid grid-cols-5 gap-1.5">
                    {STAT_KEYS.map((sk) => {
                      const sm = STAT_META[sk];
                      const active = qStat === sk;
                      return (
                        <button
                          key={sk}
                          type="button"
                          onClick={() => setQStat(sk)}
                          className={`rounded-xs border py-1.5 text-center transition ${
                            active
                              ? `${sm.bgClass} ${sm.borderClass} ${sm.textClass}`
                              : 'border-slate-700 bg-slate-950 text-slate-400'
                          }`}
                        >
                          <div className="font-display text-[11px] font-black">{sk}</div>
                          <div className="text-[9px]">{sm.label}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Pause on Travel Mode toggle */}
                <label className="flex cursor-pointer items-start gap-2.5 rounded border border-teal-500/35 bg-teal-950/25 p-2.5">
                  <input
                    type="checkbox"
                    checked={qPauseOnTravel}
                    onChange={(e) => setQPauseOnTravel(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-teal-400"
                  />
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-100">
                      <Plane className="h-3.5 w-3.5 text-teal-300" />
                      Seyahatte bu görevi duraklat
                    </div>
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      Ev / Spor Salonu gerektirir — Sefer Modu açıldığında günlük listeden otomatik
                      duraklatılır.
                    </p>
                  </div>
                </label>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="flex-1 rounded border border-slate-700 bg-slate-900 py-2 font-display text-xs font-bold text-slate-300 uppercase"
                  >
                    İptal
                  </button>
                  <button
                    type="submit"
                    className="flex-1 chamfer-sm border border-cyan-300 bg-cyan-500/25 py-2 font-display text-xs font-extrabold tracking-wider text-cyan-100 uppercase shadow-[0_0_14px_rgba(0,212,255,0.3)]"
                  >
                    {editingQuest ? 'Güncelle' : 'Kaydet'}
                  </button>
                </div>
              </form>
            </SystemPanel>
          </div>
        </div>
      )}
    </div>
  );
};
