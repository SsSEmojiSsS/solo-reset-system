import { DIFFICULTY_META, EXPEDITION_QUEST_PRESETS, PENALTY_QUEST_POOL } from '../data/presets';
import type {
  AIConfig,
  AppPreferences,
  DayRecord,
  DifficultyRank,
  HunterRank,
  PlayerProfile,
  Quest,
  SystemNotification,
  SystemState,
  TravelModeState,
} from '../types/system';

export const DEFAULT_TRAVEL_MODE: TravelModeState = {
  enabled: false,
  startedAt: null,
  returnDate: null,
  expeditionQuestsAdded: false,
};

export const DEFAULT_AI_CONFIG: AIConfig = {
  apiKey: '',
  model: 'gemini-4-hydrogen',
  customModel: '',
  personality: 'system',
};

export const DEFAULT_PREFERENCES: AppPreferences = {
  soundEnabled: true,
  hapticsEnabled: true,
};

export const STORAGE_KEY = 'solo_reset_system_v1';
export const TOTAL_DAYS = 66;
export const STAT_POINTS_PER_LEVEL = 3;

export function getLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToDateStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return getLocalDateString(dt);
}

export function diffDays(startStr: string, endStr: string): number {
  const [sy, sm, sd] = startStr.split('-').map(Number);
  const [ey, em, ed] = endStr.split('-').map(Number);
  const start = new Date(sy, sm - 1, sd).getTime();
  const end = new Date(ey, em - 1, ed).getTime();
  return Math.floor((end - start) / (1000 * 60 * 60 * 24));
}

export function getXpForNextLevel(level: number): number {
  return Math.floor(100 * Math.pow(level, 1.35));
}

export function getHunterRankInfo(
  level: number,
  completedDays: number
): {
  rank: HunterRank;
  title: string;
  isMonarch: boolean;
  badgeStyle: string;
} {
  if (level >= 50 || completedDays >= 66) {
    return {
      rank: 'GÖLGE HÜKÜMDARI',
      title: 'Ölümsüz Gölge Hükümdarı',
      isMonarch: true,
      badgeStyle:
        'bg-violet-950/90 text-violet-200 border-violet-400 shadow-[0_0_16px_rgba(139,92,246,0.55)]',
    };
  }
  if (level >= 35 || completedDays >= 50) {
    return {
      rank: 'S-RANK',
      title: 'Ulusal Seviye Avcı',
      isMonarch: true,
      badgeStyle:
        'bg-violet-950/80 text-violet-300 border-violet-400/80 shadow-[0_0_12px_rgba(139,92,246,0.45)]',
    };
  }
  if (level >= 25 || completedDays >= 36) {
    return {
      rank: 'A-RANK',
      title: 'Kızıl Kapı Fatihi',
      isMonarch: false,
      badgeStyle: 'bg-amber-950/80 text-amber-300 border-amber-400/75',
    };
  }
  if (level >= 17 || completedDays >= 24) {
    return {
      rank: 'B-RANK',
      title: 'Zindan Akıncısı',
      isMonarch: false,
      badgeStyle: 'bg-blue-950/80 text-blue-300 border-blue-400/75',
    };
  }
  if (level >= 10 || completedDays >= 14) {
    return {
      rank: 'C-RANK',
      title: 'Çelik İrade Avcısı',
      isMonarch: false,
      badgeStyle: 'bg-cyan-950/80 text-cyan-300 border-cyan-400/75',
    };
  }
  if (level >= 5 || completedDays >= 6) {
    return {
      rank: 'D-RANK',
      title: 'Kurt Avcısı',
      isMonarch: false,
      badgeStyle: 'bg-emerald-950/80 text-emerald-300 border-emerald-400/70',
    };
  }
  return {
    rank: 'E-RANK',
    title: 'Yeni Uyanmış Oyuncu',
    isMonarch: false,
    badgeStyle: 'bg-slate-800/85 text-cyan-200 border-cyan-500/50',
  };
}

export function getCurrentDayNumber(profile: PlayerProfile): number {
  const todayStr = getLocalDateString();
  const realDiff = Math.max(0, diffDays(profile.startDate, todayStr));
  const rawDay = 1 + realDiff + (profile.simulatedDayOffset || 0);
  return Math.max(1, Math.min(TOTAL_DAYS, rawDay));
}

export function createEmptyDayRecord(
  dayNumber: number,
  startDate: string,
  totalQuestCount: number,
  status: DayRecord['status'] = 'active',
  wasTravelDay = false
): DayRecord {
  return {
    dayNumber,
    date: addDaysToDateStr(startDate, dayNumber - 1),
    status,
    completedQuestIds: [],
    totalQuestCount,
    xpEarned: 0,
    waterMl: 0,
    caloriesKcal: 0,
    proteinG: 0,
    carbsG: 0,
    fatG: 0,
    meals: [],
    sleepHours: 0,
    focusMinutes: 0,
    penaltyTriggered: false,
    penaltyCleared: false,
    wasTravelDay,
  };
}

export function getActiveDailyQuests(quests: Quest[], travelEnabled: boolean): Quest[] {
  if (!travelEnabled) return quests;
  return quests.filter((q) => !q.pauseOnTravel);
}

export function createExpeditionQuests(): Quest[] {
  const nowIso = new Date().toISOString();
  return EXPEDITION_QUEST_PRESETS.map((preset) => ({
    ...preset,
    id: createQuestId('exp'),
    createdAt: nowIso,
  }));
}

export function computeVitals(
  profile: PlayerProfile,
  todayRecord: DayRecord,
  regularQuestCount: number,
  completedRegularCount: number
) {
  const maxHp = 100 + profile.stats.VIT * 5;
  const maxMp = 100 + profile.stats.INT * 5;

  const waterRatio = Math.min(
    1,
    profile.dailyWaterGoalMl > 0
      ? todayRecord.waterMl / profile.dailyWaterGoalMl
      : 0
  );
  const sleepRatio = Math.min(
    1,
    profile.dailySleepGoalHours > 0
      ? todayRecord.sleepHours / profile.dailySleepGoalHours
      : 0
  );
  // Base HP 35% so player isn't dead at 00:00, remaining 65% fills via water + sleep
  const hpFillRatio = Math.min(1, 0.35 + waterRatio * 0.35 + sleepRatio * 0.3);
  const currentHp = Math.round(maxHp * hpFillRatio);

  const questRatio =
    regularQuestCount > 0 ? Math.min(1, completedRegularCount / regularQuestCount) : 0;
  const focusRatio = Math.min(1, todayRecord.focusMinutes / 45);
  // Base MP 20%, remaining 80% fills via quests + focus sessions
  const mpFillRatio = Math.min(1, 0.2 + questRatio * 0.55 + focusRatio * 0.25);
  const currentMp = Math.round(maxMp * mpFillRatio);

  return {
    currentHp,
    maxHp,
    hpPercent: Math.round((currentHp / maxHp) * 100),
    currentMp,
    maxMp,
    mpPercent: Math.round((currentMp / maxMp) * 100),
  };
}

export function applyXpChange(
  profile: PlayerProfile,
  xpDelta: number
): {
  updatedProfile: PlayerProfile;
  leveledUpTo: number | null;
  levelsGained: number;
} {
  let level = profile.level;
  let xp = Math.max(0, profile.xp + xpDelta);
  const totalXp = Math.max(0, profile.totalXp + xpDelta);
  let freeStatPoints = profile.freeStatPoints;
  let levelsGained = 0;

  while (xp >= getXpForNextLevel(level)) {
    xp -= getXpForNextLevel(level);
    level += 1;
    levelsGained += 1;
    freeStatPoints += STAT_POINTS_PER_LEVEL;
  }

  return {
    updatedProfile: {
      ...profile,
      level,
      xp,
      totalXp,
      freeStatPoints,
    },
    leveledUpTo: levelsGained > 0 ? level : null,
    levelsGained,
  };
}

export function createInitialState(): SystemState {
  const today = getLocalDateString();
  return {
    version: 1,
    onboarded: false,
    profile: {
      name: 'Sung Jin-Woo',
      mode: 'hard',
      dailyCalorieGoal: 2200,
      dailyWaterGoalMl: 2500,
      dailySleepGoalHours: 7.5,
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
    quests: [],
    penaltyQuests: [],
    dayRecords: {},
    pendingNotifications: [],
  };
}

export function createQuestId(prefix = 'q'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createPenaltyQuestForDay(dayNumber: number): Quest {
  const template = PENALTY_QUEST_POOL[dayNumber % PENALTY_QUEST_POOL.length];
  return {
    ...template,
    id: createQuestId('pen'),
    createdAt: new Date().toISOString(),
  };
}

export function calculateStreak(
  dayRecords: Record<number, DayRecord>,
  currentDay: number,
  mode: PlayerProfile['mode']
): number {
  let streak = 0;
  const todayRec = dayRecords[currentDay];
  if (todayRec?.status === 'completed') {
    streak += 1;
  } else if (
    todayRec?.wasTravelDay &&
    todayRec.totalQuestCount > 0 &&
    todayRec.completedQuestIds.length >= todayRec.totalQuestCount
  ) {
    streak += 1;
  }

  for (let d = currentDay - 1; d >= 1; d--) {
    const rec = dayRecords[d];
    if (!rec) break;
    if (rec.status === 'completed') {
      streak += 1;
    } else if (rec.status === 'expedition' || rec.wasTravelDay) {
      // Travel / Expedition days NEVER break the streak; preserve it cleanly!
      if (rec.totalQuestCount > 0 && rec.completedQuestIds.length >= rec.totalQuestCount) {
        streak += 1;
      }
      continue;
    } else if (rec.status === 'partial' && mode === 'normal') {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

/**
 * Synchronizes day progression, evaluates past days, updates streak,
 * preserves streak & shields from Penalty Zone on Travel Mode days,
 * and triggers Hard Mode Penalty Zone if a regular previous day was missed/incomplete.
 */
export function reconcileDayRollover(state: SystemState): SystemState {
  if (!state.onboarded) return state;

  const travelMode: TravelModeState = {
    ...DEFAULT_TRAVEL_MODE,
    ...(state.travelMode || {}),
  };

  const currentDay = getCurrentDayNumber(state.profile);
  const currentEffectiveDate = addDaysToDateStr(state.profile.startDate, currentDay - 1);
  const records: Record<number, DayRecord> = { ...state.dayRecords };
  let quests = [...state.quests];
  let penaltyQuests = [...state.penaltyQuests];
  const newNotifications: SystemNotification[] = [...state.pendingNotifications];
  let triggeredPenaltyToday = false;

  const isDateCoveredByTravel = (dateStr: string): boolean => {
    if (!travelMode.enabled) return false;
    if (travelMode.startedAt && dateStr < travelMode.startedAt) return false;
    if (travelMode.returnDate && dateStr > travelMode.returnDate) return false;
    return true;
  };

  // Evaluate every day prior to currentDay
  for (let d = 1; d < currentDay; d++) {
    const dayDate = addDaysToDateStr(state.profile.startDate, d - 1);
    const existing = records[d];
    const isTravel = Boolean(existing?.wasTravelDay) || isDateCoveredByTravel(dayDate);

    if (!existing) {
      if (isTravel) {
        records[d] = createEmptyDayRecord(
          d,
          state.profile.startDate,
          getActiveDailyQuests(quests, true).length,
          'expedition',
          true
        );
      } else {
        records[d] = createEmptyDayRecord(d, state.profile.startDate, quests.length, 'missed');
        if (d === currentDay - 1 && state.profile.mode === 'hard') {
          triggeredPenaltyToday = true;
        }
      }
      continue;
    }

    if (existing.status === 'active' || existing.status === 'locked') {
      if (isTravel) {
        // Travel Mode protects this day completely: mark as Expedition Day, NO penalty, NO streak reset!
        records[d] = {
          ...existing,
          status: 'expedition',
          wasTravelDay: true,
        };
      } else {
        const activeIds = new Set(getActiveDailyQuests(quests, false).map((q) => q.id));
        const completedRegular = existing.completedQuestIds.filter((id) =>
          activeIds.has(id)
        ).length;
        const totalRequired = Math.max(existing.totalQuestCount, activeIds.size);

        if (totalRequired > 0 && completedRegular >= totalRequired) {
          records[d] = { ...existing, status: 'completed' };
        } else if (completedRegular > 0) {
          records[d] = { ...existing, status: 'partial' };
          if (state.profile.mode === 'hard' && d === currentDay - 1) {
            triggeredPenaltyToday = true;
          }
        } else {
          records[d] = { ...existing, status: 'missed' };
          if (state.profile.mode === 'hard' && d === currentDay - 1) {
            triggeredPenaltyToday = true;
          }
        }
      }
    }
  }

  // Check if Travel Mode returnDate has passed on the new current day
  let nextTravelMode = travelMode;
  if (travelMode.enabled && travelMode.returnDate && currentEffectiveDate > travelMode.returnDate) {
    nextTravelMode = { ...DEFAULT_TRAVEL_MODE };
    quests = quests.filter((q) => !q.isExpedition);
    newNotifications.push({
      id: createQuestId('trv_end'),
      variant: 'info',
      header: '[ ! ] SİSTEM BİLDİRİMİ',
      title: 'SEYAHAT PROTOKOLÜ TAMAMLANDI',
      message: `Belirlenen dönüş tarihi (${travelMode.returnDate}) geçtiği için Sefer Modu otomatik kapatıldı ve duraklatılan rutinlerin geri yüklendi.`,
      ctaLabel: 'RUTİNE DÖN',
    });
  }

  const activeQuestsToday = getActiveDailyQuests(quests, nextTravelMode.enabled);

  // Ensure current day record exists
  const existingToday = records[currentDay];
  if (!existingToday) {
    records[currentDay] = createEmptyDayRecord(
      currentDay,
      state.profile.startDate,
      activeQuestsToday.length,
      nextTravelMode.enabled ? 'expedition' : 'active',
      nextTravelMode.enabled
    );
  } else if (existingToday.status === 'locked') {
    records[currentDay] = {
      ...existingToday,
      status: nextTravelMode.enabled ? 'expedition' : 'active',
      wasTravelDay: existingToday.wasTravelDay || nextTravelMode.enabled,
      totalQuestCount: activeQuestsToday.length,
    };
  } else if (nextTravelMode.enabled && !existingToday.wasTravelDay) {
    records[currentDay] = {
      ...existingToday,
      wasTravelDay: true,
      status: 'expedition',
      totalQuestCount: activeQuestsToday.length,
    };
  }

  // Trigger Penalty Zone modal + extra quest ONLY if yesterday failed AND Travel Mode is NOT shielding it
  const todayRec = records[currentDay];
  if (triggeredPenaltyToday && !nextTravelMode.enabled && !todayRec.penaltyTriggered) {
    const newPenalty = createPenaltyQuestForDay(currentDay);
    penaltyQuests = [newPenalty];
    records[currentDay] = {
      ...todayRec,
      penaltyTriggered: true,
      penaltyCleared: false,
    };
    newNotifications.push({
      id: createQuestId('notif'),
      variant: 'penalty',
      header: '[ ! ] CEZA BÖLGESİ',
      title: 'GÜNLÜK GÖREV BAŞARISIZ OLDU!',
      message:
        'Bir önceki günün zorunlu görevlerini tamamlayamadın. Zor Mod protokolü gereği aktif serin sıfırlandı ve Ceza Görevi atandı.',
      details: [
        'Aktif Seri (Streak): 0 güne sıfırlandı',
        `Yeni Ceza Görevi: ${newPenalty.title}`,
        'Gün bitmeden ceza görevini tamamlayarak sistem dengesini geri kazan!',
      ],
      ctaLabel: 'CEZAYI KABUL ET',
    });
  }

  const streak = calculateStreak(records, currentDay, state.profile.mode);
  const bestStreak = Math.max(state.profile.bestStreak, streak);

  const todayDate = getLocalDateString();
  return {
    ...state,
    profile: {
      ...state.profile,
      streak,
      bestStreak,
      lastActiveDate: todayDate,
    },
    travelMode: nextTravelMode,
    quests,
    penaltyQuests,
    dayRecords: records,
    pendingNotifications: newNotifications,
  };
}

export function getXpForDifficulty(diff: DifficultyRank): number {
  return DIFFICULTY_META[diff].xp;
}

export function countCompletedDays(dayRecords: Record<number, DayRecord>): number {
  return Object.values(dayRecords).filter((r) => r.status === 'completed').length;
}
