import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DIFFICULTY_META } from '../data/presets';
import type { GeneratedProgramQuest } from '../services/geminiService';
import type {
  AIChatMessage,
  AIConfig,
  AppPreferences,
  DayRecord,
  DifficultyRank,
  EndOfDayReport,
  GameMode,
  MealEntry,
  PlayerProfile,
  Quest,
  StatKey,
  SystemNotification,
  SystemState,
  UrgentQuestDraft,
} from '../types/system';
import {
  DEFAULT_AI_CONFIG,
  DEFAULT_PREFERENCES,
  DEFAULT_TRAVEL_MODE,
  STORAGE_KEY,
  addDaysToDateStr,
  applyXpChange,
  calculateStreak,
  countCompletedDays,
  createEmptyDayRecord,
  createExpeditionQuests,
  createInitialState,
  createQuestId,
  getActiveDailyQuests,
  getCurrentDayNumber,
  getHunterRankInfo,
  getLocalDateString,
  reconcileDayRollover,
} from '../utils/gameLogic';
import { triggerSystemFeedback } from '../utils/systemAudio';

export interface OnboardingPayload {
  name: string;
  mode: GameMode;
  dailyCalorieGoal: number;
  dailyWaterGoalMl: number;
  dailySleepGoalHours: number;
  starterQuests: Array<{
    title: string;
    description?: string;
    difficulty: DifficultyRank;
    stat: StatKey;
    pauseOnTravel?: boolean;
  }>;
}

export interface QuestInput {
  title: string;
  description?: string;
  difficulty: DifficultyRank;
  stat: StatKey;
  pauseOnTravel?: boolean;
  isUrgent?: boolean;
}

export interface EnableTravelPayload {
  returnDate: string | null;
  addExpeditionQuests: boolean;
}

interface SystemContextValue {
  state: SystemState;
  currentDayNumber: number;
  todayRecord: DayRecord;
  completedDaysCount: number;
  hunterRankInfo: ReturnType<typeof getHunterRankInfo>;
  activeNotification: SystemNotification | null;
  travelModalOpen: boolean;
  openTravelModal: () => void;
  closeTravelModal: () => void;
  enableTravelMode: (payload: EnableTravelPayload) => void;
  disableTravelMode: () => void;
  updateTravelReturnDate: (returnDate: string | null) => void;
  updateAIConfig: (patch: Partial<AIConfig>) => void;
  updatePreferences: (patch: Partial<AppPreferences>) => void;
  appendChatMessages: (msgs: AIChatMessage[]) => void;
  clearChatHistory: () => void;
  acceptUrgentQuest: (messageId: string, draft: UrgentQuestDraft) => void;
  applyGeneratedProgram: (
    quests: GeneratedProgramQuest[],
    strategy: 'append' | 'replace'
  ) => void;
  addMealEntry: (meal: Omit<MealEntry, 'id' | 'createdAt'>) => void;
  deleteMealEntry: (mealId: string) => void;
  saveEndOfDayReport: (report: EndOfDayReport) => void;
  completeOnboarding: (payload: OnboardingPayload) => void;
  toggleQuestCompletion: (questId: string) => void;
  addQuest: (input: QuestInput) => void;
  updateQuest: (questId: string, input: QuestInput) => void;
  deleteQuest: (questId: string) => void;
  allocateStatPoint: (stat: StatKey) => void;
  adjustWater: (deltaMl: number) => void;
  adjustCalories: (deltaKcal: number) => void;
  setSleepHours: (hours: number) => void;
  addFocusMinutes: (minutes: number) => void;
  updateProfile: (
    patch: Partial<
      Pick<
        PlayerProfile,
        'name' | 'mode' | 'dailyCalorieGoal' | 'dailyWaterGoalMl' | 'dailySleepGoalHours'
      >
    >
  ) => void;
  simulateNextDay: () => void;
  exportBackup: () => string;
  importBackup: (jsonText: string) => { ok: boolean; error?: string };
  resetAllData: () => void;
  dismissNotification: () => void;
  pushNotification: (notif: Omit<SystemNotification, 'id'>) => void;
}

const SystemContext = createContext<SystemContextValue | null>(null);

function hydrateState(parsed: Partial<SystemState>): SystemState {
  const base = createInitialState();
  return reconcileDayRollover({
    ...base,
    ...parsed,
    profile: {
      ...base.profile,
      ...(parsed.profile || {}),
      stats: {
        ...base.profile.stats,
        ...(parsed.profile?.stats || {}),
      },
    },
    travelMode: {
      ...DEFAULT_TRAVEL_MODE,
      ...(parsed.travelMode || {}),
    },
    aiConfig: {
      ...DEFAULT_AI_CONFIG,
      ...(parsed.aiConfig || {}),
    },
    preferences: {
      ...DEFAULT_PREFERENCES,
      ...(parsed.preferences || {}),
    },
    aiChatHistory: Array.isArray(parsed.aiChatHistory) ? parsed.aiChatHistory : [],
    quests: Array.isArray(parsed.quests) ? parsed.quests : [],
    penaltyQuests: Array.isArray(parsed.penaltyQuests) ? parsed.penaltyQuests : [],
    dayRecords: parsed.dayRecords || {},
    pendingNotifications: Array.isArray(parsed.pendingNotifications)
      ? parsed.pendingNotifications
      : [],
  });
}

function loadStateFromStorage(): SystemState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<SystemState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
      return createInitialState();
    }
    return hydrateState(parsed);
  } catch {
    return createInitialState();
  }
}

export const SystemProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<SystemState>(() => loadStateFromStorage());
  const [travelModalOpen, setTravelModalOpen] = useState(false);
  const lastSoundedNotifIdRef = useRef<string | null>(null);
  const prefsRef = useRef<AppPreferences>(state.preferences);
  prefsRef.current = state.preferences;

  // Persist to localStorage on every state update
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors silently
    }
  }, [state]);

  // Periodically check for real midnight day rollover
  useEffect(() => {
    const timer = window.setInterval(() => {
      setState((prev) => {
        if (!prev.onboarded) return prev;
        const todayStr = getLocalDateString();
        if (prev.profile.lastActiveDate !== todayStr) {
          return reconcileDayRollover(prev);
        }
        return prev;
      });
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const currentDayNumber = useMemo(
    () => getCurrentDayNumber(state.profile),
    [state.profile]
  );

  const todayRecord = useMemo<DayRecord>(() => {
    const activeCount = getActiveDailyQuests(state.quests, state.travelMode.enabled).length;
    const raw =
      state.dayRecords[currentDayNumber] ||
      createEmptyDayRecord(
        currentDayNumber,
        state.profile.startDate,
        activeCount,
        state.travelMode.enabled ? 'expedition' : 'active',
        state.travelMode.enabled
      );
    return {
      ...raw,
      proteinG: raw.proteinG ?? 0,
      carbsG: raw.carbsG ?? 0,
      fatG: raw.fatG ?? 0,
      meals: Array.isArray(raw.meals) ? raw.meals : [],
    };
  }, [
    state.dayRecords,
    currentDayNumber,
    state.profile.startDate,
    state.quests,
    state.travelMode.enabled,
  ]);

  const completedDaysCount = useMemo(
    () => countCompletedDays(state.dayRecords),
    [state.dayRecords]
  );

  const hunterRankInfo = useMemo(
    () => getHunterRankInfo(state.profile.level, completedDaysCount),
    [state.profile.level, completedDaysCount]
  );

  const activeNotification = state.pendingNotifications[0] ?? null;

  // Automatically trigger sci-fi SFX & Haptics for Level-Up and Penalty/Error modals
  useEffect(() => {
    if (!activeNotification) return;
    if (lastSoundedNotifIdRef.current === activeNotification.id) return;
    lastSoundedNotifIdRef.current = activeNotification.id;

    if (activeNotification.variant === 'levelup') {
      triggerSystemFeedback('levelup', prefsRef.current);
    } else if (activeNotification.variant === 'penalty') {
      triggerSystemFeedback('alarm', prefsRef.current);
    }
  }, [activeNotification]);

  const openTravelModal = useCallback(() => setTravelModalOpen(true), []);
  const closeTravelModal = useCallback(() => setTravelModalOpen(false), []);

  const enableTravelMode = useCallback((payload: EnableTravelPayload) => {
    setState((prev) => {
      const dayNum = getCurrentDayNumber(prev.profile);
      const effectiveDate = addDaysToDateStr(prev.profile.startDate, dayNum - 1);

      let nextQuests = prev.quests.filter((q) => !q.isExpedition);
      if (payload.addExpeditionQuests) {
        nextQuests = [...nextQuests, ...createExpeditionQuests()];
      }

      const activeQuests = getActiveDailyQuests(nextQuests, true);
      const existingRec =
        prev.dayRecords[dayNum] ||
        createEmptyDayRecord(
          dayNum,
          prev.profile.startDate,
          activeQuests.length,
          'expedition',
          true
        );

      const updatedRecord: DayRecord = {
        ...existingRec,
        status: 'expedition',
        wasTravelDay: true,
        totalQuestCount: activeQuests.length,
      };

      const nextRecords = {
        ...prev.dayRecords,
        [dayNum]: updatedRecord,
      };

      const streak = calculateStreak(nextRecords, dayNum, prev.profile.mode);

      return {
        ...prev,
        profile: {
          ...prev.profile,
          streak,
          bestStreak: Math.max(prev.profile.bestStreak, streak),
        },
        travelMode: {
          enabled: true,
          startedAt: effectiveDate,
          returnDate: payload.returnDate || null,
          expeditionQuestsAdded: payload.addExpeditionQuests,
        },
        quests: nextQuests,
        dayRecords: nextRecords,
      };
    });
    setTravelModalOpen(false);
  }, []);

  const disableTravelMode = useCallback(() => {
    setState((prev) => {
      const dayNum = getCurrentDayNumber(prev.profile);
      const remainingQuests = prev.quests.filter((q) => !q.isExpedition);
      const remainingIds = new Set(remainingQuests.map((q) => q.id));

      const existingRec = prev.dayRecords[dayNum];
      let nextRecords = prev.dayRecords;

      if (existingRec) {
        const completedRegularCount = existingRec.completedQuestIds.filter((id) =>
          remainingIds.has(id)
        ).length;
        const allDone =
          remainingQuests.length > 0 && completedRegularCount >= remainingQuests.length;

        nextRecords = {
          ...prev.dayRecords,
          [dayNum]: {
            ...existingRec,
            totalQuestCount: remainingQuests.length,
            status: allDone ? 'completed' : existingRec.wasTravelDay ? 'expedition' : 'active',
          },
        };
      }

      const streak = calculateStreak(nextRecords, dayNum, prev.profile.mode);

      return {
        ...prev,
        profile: {
          ...prev.profile,
          streak,
          bestStreak: Math.max(prev.profile.bestStreak, streak),
        },
        travelMode: { ...DEFAULT_TRAVEL_MODE },
        quests: remainingQuests,
        dayRecords: nextRecords,
        pendingNotifications: [
          ...prev.pendingNotifications,
          {
            id: createQuestId('trv_off'),
            variant: 'info',
            header: '[ ! ] SİSTEM BİLDİRİMİ',
            title: 'SEFER MODU KAPATILDI',
            message:
              'Seyahat Protokolü sonlandırıldı. Geçici sefer görevleri temizlendi ve duraklatılan rutinlerin tekrar aktif edildi.',
            ctaLabel: 'RUTİNE DÖN',
          },
        ],
      };
    });
  }, []);

  const updateTravelReturnDate = useCallback((returnDate: string | null) => {
    setState((prev) => ({
      ...prev,
      travelMode: {
        ...prev.travelMode,
        returnDate: returnDate || null,
      },
    }));
  }, []);

  const updateAIConfig = useCallback((patch: Partial<AIConfig>) => {
    setState((prev) => ({
      ...prev,
      aiConfig: {
        ...DEFAULT_AI_CONFIG,
        ...prev.aiConfig,
        ...patch,
      },
    }));
  }, []);

  const updatePreferences = useCallback((patch: Partial<AppPreferences>) => {
    setState((prev) => ({
      ...prev,
      preferences: {
        ...DEFAULT_PREFERENCES,
        ...prev.preferences,
        ...patch,
      },
    }));
  }, []);

  const appendChatMessages = useCallback((msgs: AIChatMessage[]) => {
    setState((prev) => ({
      ...prev,
      aiChatHistory: [...prev.aiChatHistory, ...msgs].slice(-60),
    }));
  }, []);

  const clearChatHistory = useCallback(() => {
    setState((prev) => ({
      ...prev,
      aiChatHistory: [],
    }));
  }, []);

  const acceptUrgentQuest = useCallback((messageId: string, draft: UrgentQuestDraft) => {
    triggerSystemFeedback('quest', prefsRef.current);
    setState((prev) => {
      const newQuest: Quest = {
        id: createQuestId('urg'),
        title: draft.title.trim(),
        description: draft.description?.trim(),
        difficulty: draft.difficulty,
        xpReward: DIFFICULTY_META[draft.difficulty].xp,
        stat: draft.stat,
        isUrgent: true,
        pauseOnTravel: false,
        createdAt: new Date().toISOString(),
      };

      const nextQuests = [newQuest, ...prev.quests];
      const dayNum = getCurrentDayNumber(prev.profile);
      const activeQuests = getActiveDailyQuests(nextQuests, prev.travelMode.enabled);
      const existingRec =
        prev.dayRecords[dayNum] ||
        createEmptyDayRecord(
          dayNum,
          prev.profile.startDate,
          activeQuests.length,
          prev.travelMode.enabled ? 'expedition' : 'active',
          prev.travelMode.enabled
        );

      return {
        ...prev,
        quests: nextQuests,
        aiChatHistory: prev.aiChatHistory.map((m) =>
          m.id === messageId && m.urgentQuest
            ? { ...m, urgentQuest: { ...m.urgentQuest, accepted: true } }
            : m
        ),
        dayRecords: {
          ...prev.dayRecords,
          [dayNum]: {
            ...existingRec,
            totalQuestCount: activeQuests.length,
          },
        },
        pendingNotifications: [
          ...prev.pendingNotifications,
          {
            id: createQuestId('urg_ok'),
            variant: 'levelup',
            header: '[ ! ] ACİL GÖREV KABUL EDİLDİ',
            title: newQuest.title,
            message:
              'Acil Görev bugünkü listene eklendi. Tamamladığında ekstra XP ve stat puanı kazanacaksın!',
            details: [
              `Zorluk: ${newQuest.difficulty}-RANK (+${newQuest.xpReward} XP)`,
              `Bağlı Stat: ${newQuest.stat}`,
            ],
            ctaLabel: 'GÖREVE BAŞLA',
          },
        ],
      };
    });
  }, []);

  const applyGeneratedProgram = useCallback(
    (generated: GeneratedProgramQuest[], strategy: 'append' | 'replace') => {
      setState((prev) => {
        const created: Quest[] = generated.map((g) => ({
          id: createQuestId('aiq'),
          title: g.title.trim(),
          description: g.description?.trim() || undefined,
          difficulty: g.difficulty,
          xpReward: DIFFICULTY_META[g.difficulty].xp,
          stat: g.stat,
          pauseOnTravel: Boolean(g.pauseOnTravel),
          createdAt: new Date().toISOString(),
        }));

        const nextQuests =
          strategy === 'replace'
            ? [...created, ...prev.quests.filter((q) => q.isExpedition)]
            : [...prev.quests, ...created];

        const dayNum = getCurrentDayNumber(prev.profile);
        const activeQuests = getActiveDailyQuests(nextQuests, prev.travelMode.enabled);
        const existingRec =
          prev.dayRecords[dayNum] ||
          createEmptyDayRecord(
            dayNum,
            prev.profile.startDate,
            activeQuests.length,
            prev.travelMode.enabled ? 'expedition' : 'active',
            prev.travelMode.enabled
          );

        return {
          ...prev,
          quests: nextQuests,
          dayRecords: {
            ...prev.dayRecords,
            [dayNum]: {
              ...existingRec,
              totalQuestCount: activeQuests.length,
            },
          },
          pendingNotifications: [
            ...prev.pendingNotifications,
            {
              id: createQuestId('prog_ok'),
              variant: 'success',
              header: '[ ! ] SİSTEM PROGRAMI KURULDU',
              title: `${created.length} GÜNLÜK GÖREV EKLENDİ`,
              message:
                strategy === 'replace'
                  ? 'Eski rutinlerin yenilendi ve 66 günlük AI programın aktif edildi.'
                  : 'Yapay zeka tarafından üretilen 66 günlük görevler listene eklendi.',
              details: [
                `Seyahatte Duraklayacak Görev: ${created.filter((c) => c.pauseOnTravel).length}`,
                'Görevler sekmesinden hemen takip etmeye başlayabilirsin.',
              ],
              ctaLabel: 'HARİKA',
            },
          ],
        };
      });
    },
    []
  );

  const pushNotification = useCallback((notif: Omit<SystemNotification, 'id'>) => {
    setState((prev) => ({
      ...prev,
      pendingNotifications: [
        ...prev.pendingNotifications,
        { ...notif, id: createQuestId('notif') },
      ],
    }));
  }, []);

  const dismissNotification = useCallback(() => {
    setState((prev) => ({
      ...prev,
      pendingNotifications: prev.pendingNotifications.slice(1),
    }));
  }, []);

  const completeOnboarding = useCallback((payload: OnboardingPayload) => {
    const today = getLocalDateString();
    const initialQuests: Quest[] = payload.starterQuests.map((q) => ({
      id: createQuestId('q'),
      title: q.title.trim(),
      description: q.description?.trim(),
      difficulty: q.difficulty,
      xpReward: DIFFICULTY_META[q.difficulty].xp,
      stat: q.stat,
      pauseOnTravel: Boolean(q.pauseOnTravel),
      createdAt: new Date().toISOString(),
    }));

    const day1 = createEmptyDayRecord(1, today, initialQuests.length, 'active');

    setState({
      version: 1,
      onboarded: true,
      profile: {
        name: payload.name.trim() || 'Oyuncu',
        mode: payload.mode,
        dailyCalorieGoal: payload.dailyCalorieGoal,
        dailyWaterGoalMl: payload.dailyWaterGoalMl,
        dailySleepGoalHours: payload.dailySleepGoalHours,
        level: 1,
        xp: 0,
        totalXp: 0,
        streak: 0,
        bestStreak: 0,
        freeStatPoints: 3,
        stats: {
          STR: 10,
          AGI: 10,
          VIT: 10,
          INT: 10,
          PER: 10,
        },
        startDate: today,
        lastActiveDate: today,
        simulatedDayOffset: 0,
      },
      travelMode: { ...DEFAULT_TRAVEL_MODE },
      aiConfig: { ...DEFAULT_AI_CONFIG },
      preferences: { ...DEFAULT_PREFERENCES },
      aiChatHistory: [],
      quests: initialQuests,
      penaltyQuests: [],
      dayRecords: { 1: day1 },
      pendingNotifications: [
        {
          id: createQuestId('notif'),
          variant: 'success',
          header: '[ ! ] SİSTEM BİLDİRİMİ',
          title: 'UYANIŞ PROTOKOLÜ BAŞLATILDI',
          message: `Hoş geldin, ${payload.name.trim() || 'Oyuncu'}. 66 Günlük Yaşam Sıfırlama Zindanı açıldı.`,
          details: [
            `Mod: ${payload.mode === 'hard' ? 'Ceza Bölgesi (Zor Mod)' : 'Normal Mod'}`,
            'Başlangıç Hediyesi: +3 Serbest Stat Puanı (Durum ekranından dağıtabilirsin)',
            'Günlük görevlerini tamamlayarak Seviye ve Rütbe atla!',
          ],
          ctaLabel: 'ZİNDANA GİR',
        },
      ],
    });
  }, []);

  const toggleQuestCompletion = useCallback((questId: string) => {
    setState((prev) => {
      const dayNum = getCurrentDayNumber(prev.profile);
      const travelOn = prev.travelMode.enabled;
      const activeQuests = getActiveDailyQuests(prev.quests, travelOn);
      const existingRec =
        prev.dayRecords[dayNum] ||
        createEmptyDayRecord(
          dayNum,
          prev.profile.startDate,
          activeQuests.length,
          travelOn ? 'expedition' : 'active',
          travelOn
        );

      const allQuests = [...prev.quests, ...prev.penaltyQuests];
      const quest = allQuests.find((q) => q.id === questId);
      if (!quest) return prev;

      const isAlreadyDone = existingRec.completedQuestIds.includes(questId);
      const statGain = DIFFICULTY_META[quest.difficulty].statGain;
      const newNotifications = [...prev.pendingNotifications];

      let updatedProfile = { ...prev.profile, stats: { ...prev.profile.stats } };
      let updatedCompletedIds: string[];
      let xpEarnedToday = existingRec.xpEarned;
      let penaltyCleared = existingRec.penaltyCleared;

      if (isAlreadyDone) {
        updatedCompletedIds = existingRec.completedQuestIds.filter((id) => id !== questId);
        xpEarnedToday = Math.max(0, xpEarnedToday - quest.xpReward);
        updatedProfile.xp = Math.max(0, updatedProfile.xp - quest.xpReward);
        updatedProfile.totalXp = Math.max(0, updatedProfile.totalXp - quest.xpReward);
        updatedProfile.stats[quest.stat] = Math.max(
          1,
          updatedProfile.stats[quest.stat] - statGain
        );
        if (quest.isPenalty) {
          penaltyCleared = false;
        }
      } else {
        updatedCompletedIds = [...existingRec.completedQuestIds, questId];
        xpEarnedToday += quest.xpReward;
        updatedProfile.stats[quest.stat] += statGain;

        const xpResult = applyXpChange(updatedProfile, quest.xpReward);
        updatedProfile = xpResult.updatedProfile;

        if (!xpResult.leveledUpTo) {
          triggerSystemFeedback('quest', prev.preferences);
        }

        if (xpResult.leveledUpTo) {
          const oldRank = getHunterRankInfo(
            prev.profile.level,
            countCompletedDays(prev.dayRecords)
          ).rank;
          const newRankInfo = getHunterRankInfo(
            xpResult.leveledUpTo,
            countCompletedDays(prev.dayRecords)
          );
          const details = [
            `Yeni Seviye: LV. ${xpResult.leveledUpTo}`,
            `Kazanılan Serbest Stat Puanı: +${xpResult.levelsGained * 3}`,
            'Tüm stat potansiyelin yükseldi. Durum ekranından puanlarını dağıt!',
          ];
          if (oldRank !== newRankInfo.rank) {
            details.unshift(`RÜTBE YÜKSELDİ: ${oldRank} → ${newRankInfo.rank}`);
          }
          newNotifications.push({
            id: createQuestId('lvl'),
            variant: 'levelup',
            header: '[ ! ] SEVİYE ATLADIN!',
            title: `SEVİYE ${xpResult.leveledUpTo} ULAŞILDI`,
            message:
              'Sınırlarını aştın. Sistem fiziksel ve zihinsel kapasiteni güncelledi.',
            details,
            ctaLabel: 'GÜCÜ KABUL ET',
          });
        }

        if (quest.isPenalty) {
          penaltyCleared = true;
          newNotifications.push({
            id: createQuestId('pen_ok'),
            variant: 'success',
            header: '[ ! ] CEZA TAMAMLANDI',
            title: 'CEZA BÖLGESİNDEN SAĞ ÇIKTIN',
            message: `Ceza görevini tamamladın (+${quest.xpReward} XP, +${statGain} ${quest.stat}). Sistem dengesi normale döndü.`,
            ctaLabel: 'DEVAM ET',
          });
        }
      }

      const activeIds = new Set(activeQuests.map((q) => q.id));
      const prevCompletedActiveCount = existingRec.completedQuestIds.filter((id) =>
        activeIds.has(id)
      ).length;
      const completedActiveCount = updatedCompletedIds.filter((id) =>
        activeIds.has(id)
      ).length;
      const allActiveDone =
        activeQuests.length > 0 && completedActiveCount >= activeQuests.length;
      const wasAllDoneBefore =
        activeQuests.length > 0 && prevCompletedActiveCount >= activeQuests.length;

      const newStatus: DayRecord['status'] = travelOn
        ? 'expedition'
        : allActiveDone
        ? 'completed'
        : 'active';

      const updatedRecord: DayRecord = {
        ...existingRec,
        completedQuestIds: updatedCompletedIds,
        totalQuestCount: activeQuests.length,
        xpEarned: xpEarnedToday,
        status: newStatus,
        wasTravelDay: existingRec.wasTravelDay || travelOn,
        penaltyCleared,
      };

      const nextDayRecords = {
        ...prev.dayRecords,
        [dayNum]: updatedRecord,
      };

      const streak = calculateStreak(nextDayRecords, dayNum, updatedProfile.mode);
      updatedProfile.streak = streak;
      updatedProfile.bestStreak = Math.max(updatedProfile.bestStreak, streak);

      if (!wasAllDoneBefore && allActiveDone && !isAlreadyDone) {
        newNotifications.push({
          id: createQuestId('day_clear'),
          variant: 'success',
          header: travelOn ? '[ ! ] SEFER GÖREVLERİ TAMAMLANDI' : '[ ! ] SİSTEM BİLDİRİMİ',
          title: travelOn
            ? `GÜN ${dayNum} SEFERİ BAŞARIYLA TAMAMLANDI!`
            : `GÜN ${dayNum} ZİNDANI TEMİZLENDİ!`,
          message: travelOn
            ? 'Seyahat sırasında aktif kalan tüm görevlerini bitirdin. XP ve serin korundu!'
            : 'Bugünün tüm günlük görevlerini eksiksiz tamamladın. Güçlenmeye devam et!',
          details: [
            `Aktif Seri: ${streak} Gün`,
            `Bugün Kazanılan XP: +${xpEarnedToday} XP`,
            travelOn
              ? 'Seyahat Protokolü: 66 Gün haritasında Sefer Günü olarak işlendi.'
              : updatedProfile.mode === 'hard'
              ? 'Ceza Bölgesi koruması aktif — bugün güvendesin!'
              : '66 Günlük haritada bugünkü hücre parladı.',
          ],
          ctaLabel: 'HARİKA',
        });
      }

      return {
        ...prev,
        profile: updatedProfile,
        dayRecords: nextDayRecords,
        pendingNotifications: newNotifications,
      };
    });
  }, []);

  const addQuest = useCallback((input: QuestInput) => {
    setState((prev) => {
      const newQuest: Quest = {
        id: createQuestId('q'),
        title: input.title.trim(),
        description: input.description?.trim() || undefined,
        difficulty: input.difficulty,
        xpReward: DIFFICULTY_META[input.difficulty].xp,
        stat: input.stat,
        pauseOnTravel: Boolean(input.pauseOnTravel),
        isUrgent: Boolean(input.isUrgent),
        createdAt: new Date().toISOString(),
      };
      const dayNum = getCurrentDayNumber(prev.profile);
      const nextQuests = [...prev.quests, newQuest];
      const activeQuests = getActiveDailyQuests(nextQuests, prev.travelMode.enabled);
      const activeIds = new Set(activeQuests.map((q) => q.id));

      const existingRec =
        prev.dayRecords[dayNum] ||
        createEmptyDayRecord(
          dayNum,
          prev.profile.startDate,
          activeQuests.length,
          prev.travelMode.enabled ? 'expedition' : 'active',
          prev.travelMode.enabled
        );

      const completedActive = existingRec.completedQuestIds.filter((id) =>
        activeIds.has(id)
      ).length;

      return {
        ...prev,
        quests: nextQuests,
        dayRecords: {
          ...prev.dayRecords,
          [dayNum]: {
            ...existingRec,
            totalQuestCount: activeQuests.length,
            status: prev.travelMode.enabled
              ? 'expedition'
              : activeQuests.length > 0 && completedActive >= activeQuests.length
              ? 'completed'
              : 'active',
          },
        },
      };
    });
  }, []);

  const updateQuest = useCallback((questId: string, input: QuestInput) => {
    setState((prev) => {
      const nextQuests = prev.quests.map((q) =>
        q.id === questId
          ? {
              ...q,
              title: input.title.trim(),
              description: input.description?.trim() || undefined,
              difficulty: input.difficulty,
              xpReward: DIFFICULTY_META[input.difficulty].xp,
              stat: input.stat,
              pauseOnTravel: Boolean(input.pauseOnTravel),
            }
          : q
      );

      const dayNum = getCurrentDayNumber(prev.profile);
      const activeQuests = getActiveDailyQuests(nextQuests, prev.travelMode.enabled);
      const existingRec = prev.dayRecords[dayNum];

      return {
        ...prev,
        quests: nextQuests,
        dayRecords: existingRec
          ? {
              ...prev.dayRecords,
              [dayNum]: {
                ...existingRec,
                totalQuestCount: activeQuests.length,
              },
            }
          : prev.dayRecords,
      };
    });
  }, []);

  const deleteQuest = useCallback((questId: string) => {
    setState((prev) => {
      const nextQuests = prev.quests.filter((q) => q.id !== questId);
      const dayNum = getCurrentDayNumber(prev.profile);
      const existingRec = prev.dayRecords[dayNum];
      if (!existingRec) {
        return { ...prev, quests: nextQuests };
      }
      const nextCompleted = existingRec.completedQuestIds.filter((id) => id !== questId);
      const activeQuests = getActiveDailyQuests(nextQuests, prev.travelMode.enabled);
      const activeIds = new Set(activeQuests.map((q) => q.id));
      const completedActive = nextCompleted.filter((id) => activeIds.has(id)).length;

      return {
        ...prev,
        quests: nextQuests,
        dayRecords: {
          ...prev.dayRecords,
          [dayNum]: {
            ...existingRec,
            completedQuestIds: nextCompleted,
            totalQuestCount: activeQuests.length,
            status: prev.travelMode.enabled
              ? 'expedition'
              : activeQuests.length > 0 && completedActive >= activeQuests.length
              ? 'completed'
              : 'active',
          },
        },
      };
    });
  }, []);

  const allocateStatPoint = useCallback((stat: StatKey) => {
    setState((prev) => {
      if (prev.profile.freeStatPoints <= 0) return prev;
      triggerSystemFeedback('light', prev.preferences);
      return {
        ...prev,
        profile: {
          ...prev.profile,
          freeStatPoints: prev.profile.freeStatPoints - 1,
          stats: {
            ...prev.profile.stats,
            [stat]: prev.profile.stats[stat] + 1,
          },
        },
      };
    });
  }, []);

  const updateTodayMetrics = useCallback(
    (updater: (rec: DayRecord) => DayRecord) => {
      setState((prev) => {
        const dayNum = getCurrentDayNumber(prev.profile);
        const activeCount = getActiveDailyQuests(prev.quests, prev.travelMode.enabled).length;
        const existingRec =
          prev.dayRecords[dayNum] ||
          createEmptyDayRecord(
            dayNum,
            prev.profile.startDate,
            activeCount,
            prev.travelMode.enabled ? 'expedition' : 'active',
            prev.travelMode.enabled
          );
        return {
          ...prev,
          dayRecords: {
            ...prev.dayRecords,
            [dayNum]: updater(existingRec),
          },
        };
      });
    },
    []
  );

  const addMealEntry = useCallback(
    (meal: Omit<MealEntry, 'id' | 'createdAt'>) => {
      const entry: MealEntry = {
        ...meal,
        id: createQuestId('meal'),
        createdAt: new Date().toISOString(),
      };
      updateTodayMetrics((rec) => ({
        ...rec,
        caloriesKcal: Math.max(0, rec.caloriesKcal + entry.calories),
        proteinG: Math.max(0, (rec.proteinG ?? 0) + entry.protein),
        carbsG: Math.max(0, (rec.carbsG ?? 0) + entry.carbs),
        fatG: Math.max(0, (rec.fatG ?? 0) + entry.fat),
        meals: [entry, ...(rec.meals || [])],
      }));
    },
    [updateTodayMetrics]
  );

  const deleteMealEntry = useCallback(
    (mealId: string) => {
      updateTodayMetrics((rec) => {
        const currentMeals = rec.meals || [];
        const target = currentMeals.find((m) => m.id === mealId);
        if (!target) return rec;
        return {
          ...rec,
          caloriesKcal: Math.max(0, rec.caloriesKcal - target.calories),
          proteinG: Math.max(0, (rec.proteinG ?? 0) - target.protein),
          carbsG: Math.max(0, (rec.carbsG ?? 0) - target.carbs),
          fatG: Math.max(0, (rec.fatG ?? 0) - target.fat),
          meals: currentMeals.filter((m) => m.id !== mealId),
        };
      });
    },
    [updateTodayMetrics]
  );

  const saveEndOfDayReport = useCallback(
    (report: EndOfDayReport) => {
      updateTodayMetrics((rec) => ({
        ...rec,
        endOfDayReport: report,
      }));
    },
    [updateTodayMetrics]
  );

  const adjustWater = useCallback(
    (deltaMl: number) => {
      updateTodayMetrics((rec) => ({
        ...rec,
        waterMl: Math.max(0, Math.min(8000, rec.waterMl + deltaMl)),
      }));
    },
    [updateTodayMetrics]
  );

  const adjustCalories = useCallback(
    (deltaKcal: number) => {
      updateTodayMetrics((rec) => ({
        ...rec,
        caloriesKcal: Math.max(0, Math.min(8000, rec.caloriesKcal + deltaKcal)),
      }));
    },
    [updateTodayMetrics]
  );

  const setSleepHours = useCallback(
    (hours: number) => {
      const clamped = Math.max(0, Math.min(14, Math.round(hours * 2) / 2));
      updateTodayMetrics((rec) => ({
        ...rec,
        sleepHours: clamped,
      }));
    },
    [updateTodayMetrics]
  );

  const addFocusMinutes = useCallback((minutes: number) => {
    if (minutes <= 0) return;
    setState((prev) => {
      const dayNum = getCurrentDayNumber(prev.profile);
      const activeCount = getActiveDailyQuests(prev.quests, prev.travelMode.enabled).length;
      const existingRec =
        prev.dayRecords[dayNum] ||
        createEmptyDayRecord(
          dayNum,
          prev.profile.startDate,
          activeCount,
          prev.travelMode.enabled ? 'expedition' : 'active',
          prev.travelMode.enabled
        );
      const bonusXp = Math.max(15, Math.round(minutes * 2));
      const intGain = minutes >= 45 ? 2 : 1;
      const perGain = minutes >= 25 ? 1 : 0;

      const boostedProfile: PlayerProfile = {
        ...prev.profile,
        stats: {
          ...prev.profile.stats,
          INT: prev.profile.stats.INT + intGain,
          PER: prev.profile.stats.PER + perGain,
        },
      };

      const xpRes = applyXpChange(boostedProfile, bonusXp);
      if (!xpRes.leveledUpTo) {
        triggerSystemFeedback('levelup', prev.preferences);
      }
      const notifications = [...prev.pendingNotifications];

      notifications.push({
        id: createQuestId('raid_clear'),
        variant: xpRes.leveledUpTo ? 'levelup' : 'success',
        header: '[ ! ] ZİNDAN TEMİZLENDİ!',
        title: `${minutes} DK ODAKLANMA RAİDİ TAMAMLANDI`,
        message: xpRes.leveledUpTo
          ? `Derin odaklanma seni SEVİYE ${xpRes.leveledUpTo} rütbesine yükseltti! Mana (MP) yenilendi.`
          : 'Zihinsel zindanı temizledin! Mana (MP) doldu ve zihin statların güçlendi.',
        details: [
          `Ödül: +${bonusXp} XP`,
          `Stat Artışı: +${intGain} INT (Zeka)${perGain > 0 ? `, +${perGain} PER (İrade)` : ''}`,
          ...(xpRes.leveledUpTo
            ? [`Seviye Atlandı! +${xpRes.levelsGained * 3} Serbest Stat Puanı kazanıldı`]
            : []),
        ],
        ctaLabel: 'ÖDÜLÜ AL',
      });

      return {
        ...prev,
        profile: xpRes.updatedProfile,
        dayRecords: {
          ...prev.dayRecords,
          [dayNum]: {
            ...existingRec,
            focusMinutes: existingRec.focusMinutes + minutes,
            xpEarned: existingRec.xpEarned + bonusXp,
          },
        },
        pendingNotifications: notifications,
      };
    });
  }, []);

  const updateProfile = useCallback(
    (
      patch: Partial<
        Pick<
          PlayerProfile,
          'name' | 'mode' | 'dailyCalorieGoal' | 'dailyWaterGoalMl' | 'dailySleepGoalHours'
        >
      >
    ) => {
      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          ...patch,
        },
      }));
    },
    []
  );

  const simulateNextDay = useCallback(() => {
    setState((prev) => {
      const nextState: SystemState = {
        ...prev,
        profile: {
          ...prev.profile,
          simulatedDayOffset: (prev.profile.simulatedDayOffset || 0) + 1,
        },
      };
      return reconcileDayRollover(nextState);
    });
  }, []);

  const exportBackup = useCallback(() => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const importBackup = useCallback((jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<SystemState>;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        !parsed.profile ||
        !Array.isArray(parsed.quests)
      ) {
        return { ok: false, error: 'Geçersiz Sistem yedek dosyası formatı.' };
      }
      const hydrated = hydrateState({
        ...parsed,
        pendingNotifications: [
          {
            id: createQuestId('imp'),
            variant: 'success',
            header: '[ ! ] SİSTEM BİLDİRİMİ',
            title: 'VERİ YEDEĞİ GERİ YÜKLENDİ',
            message: `${parsed.profile.name} adlı oyuncunun tüm 66 günlük ilerlemesi başarıyla yüklendi.`,
            ctaLabel: 'TAMAM',
          },
        ],
      });
      setState(hydrated);
      return { ok: true };
    } catch {
      return { ok: false, error: 'JSON dosyası okunamadı. Lütfen geçerli bir yedek seçin.' };
    }
  }, []);

  const resetAllData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(createInitialState());
  }, []);

  const value = useMemo<SystemContextValue>(
    () => ({
      state,
      currentDayNumber,
      todayRecord,
      completedDaysCount,
      hunterRankInfo,
      activeNotification,
      travelModalOpen,
      openTravelModal,
      closeTravelModal,
      enableTravelMode,
      disableTravelMode,
      updateTravelReturnDate,
      updateAIConfig,
      updatePreferences,
      appendChatMessages,
      clearChatHistory,
      acceptUrgentQuest,
      applyGeneratedProgram,
      addMealEntry,
      deleteMealEntry,
      saveEndOfDayReport,
      completeOnboarding,
      toggleQuestCompletion,
      addQuest,
      updateQuest,
      deleteQuest,
      allocateStatPoint,
      adjustWater,
      adjustCalories,
      setSleepHours,
      addFocusMinutes,
      updateProfile,
      simulateNextDay,
      exportBackup,
      importBackup,
      resetAllData,
      dismissNotification,
      pushNotification,
    }),
    [
      state,
      currentDayNumber,
      todayRecord,
      completedDaysCount,
      hunterRankInfo,
      activeNotification,
      travelModalOpen,
      openTravelModal,
      closeTravelModal,
      enableTravelMode,
      disableTravelMode,
      updateTravelReturnDate,
      updateAIConfig,
      updatePreferences,
      appendChatMessages,
      clearChatHistory,
      acceptUrgentQuest,
      applyGeneratedProgram,
      addMealEntry,
      deleteMealEntry,
      saveEndOfDayReport,
      completeOnboarding,
      toggleQuestCompletion,
      addQuest,
      updateQuest,
      deleteQuest,
      allocateStatPoint,
      adjustWater,
      adjustCalories,
      setSleepHours,
      addFocusMinutes,
      updateProfile,
      simulateNextDay,
      exportBackup,
      importBackup,
      resetAllData,
      dismissNotification,
      pushNotification,
    ]
  );

  return <SystemContext.Provider value={value}>{children}</SystemContext.Provider>;
};

export function useSystem() {
  const ctx = useContext(SystemContext);
  if (!ctx) throw new Error('useSystem must be used inside SystemProvider');
  return ctx;
}
