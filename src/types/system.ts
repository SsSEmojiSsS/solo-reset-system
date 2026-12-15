export type StatKey = 'STR' | 'AGI' | 'VIT' | 'INT' | 'PER';

export type DifficultyRank = 'E' | 'D' | 'C' | 'B' | 'A' | 'S';

export type HunterRank =
  | 'E-RANK'
  | 'D-RANK'
  | 'C-RANK'
  | 'B-RANK'
  | 'A-RANK'
  | 'S-RANK'
  | 'GÖLGE HÜKÜMDARI';

export type GameMode = 'normal' | 'hard';

export type TabId = 'quests' | 'map' | 'ai' | 'status';

export type DayStatus =
  | 'completed'
  | 'partial'
  | 'missed'
  | 'active'
  | 'locked'
  | 'expedition';

export type AIPersonality = 'system' | 'gardas' | 'commander';

export type ReportGrade = 'S' | 'A' | 'B' | 'C' | 'D';

export interface AppPreferences {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
}

export interface AIConfig {
  apiKey: string;
  model: string;
  customModel: string;
  personality: AIPersonality;
}

export interface UrgentQuestDraft {
  title: string;
  description: string;
  difficulty: DifficultyRank;
  stat: StatKey;
  xpReward: number;
  accepted?: boolean;
}

export interface AIChatMessage {
  id: string;
  role: 'system' | 'user';
  text: string;
  timestamp: string;
  personality?: AIPersonality;
  urgentQuest?: UrgentQuestDraft;
  isError?: boolean;
}

export interface MealEntry {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  note?: string;
  createdAt: string;
}

export interface EndOfDayReport {
  grade: ReportGrade;
  headline: string;
  summary: string;
  strengths: string[];
  improvements: string[];
  tomorrowOrder: string;
  generatedAt: string;
}

export interface TravelModeState {
  enabled: boolean;
  startedAt: string | null;
  returnDate: string | null;
  expeditionQuestsAdded: boolean;
}

export interface PlayerStats {
  STR: number; // Güç
  AGI: number; // Çeviklik
  VIT: number; // Dayanıklılık
  INT: number; // Zeka
  PER: number; // İrade
}

export interface Quest {
  id: string;
  title: string;
  description?: string;
  difficulty: DifficultyRank;
  xpReward: number;
  stat: StatKey;
  isPenalty?: boolean;
  isUrgent?: boolean;
  pauseOnTravel?: boolean;
  isExpedition?: boolean;
  createdAt: string;
}

export interface DayRecord {
  dayNumber: number;
  date: string; // YYYY-MM-DD
  status: DayStatus;
  completedQuestIds: string[];
  totalQuestCount: number;
  xpEarned: number;
  waterMl: number;
  caloriesKcal: number;
  proteinG?: number;
  carbsG?: number;
  fatG?: number;
  meals?: MealEntry[];
  sleepHours: number;
  focusMinutes: number;
  penaltyTriggered: boolean;
  penaltyCleared: boolean;
  wasTravelDay?: boolean;
  endOfDayReport?: EndOfDayReport;
}

export interface PlayerProfile {
  name: string;
  mode: GameMode;
  dailyCalorieGoal: number;
  dailyWaterGoalMl: number;
  dailySleepGoalHours: number;
  level: number;
  xp: number;
  totalXp: number;
  streak: number;
  bestStreak: number;
  freeStatPoints: number;
  stats: PlayerStats;
  startDate: string; // YYYY-MM-DD
  lastActiveDate: string; // YYYY-MM-DD
  simulatedDayOffset: number;
}

export interface SystemNotification {
  id: string;
  variant: 'info' | 'levelup' | 'penalty' | 'success';
  header?: string;
  title: string;
  message: string;
  details?: string[];
  ctaLabel?: string;
}

export interface SystemState {
  version: number;
  onboarded: boolean;
  profile: PlayerProfile;
  travelMode: TravelModeState;
  aiConfig: AIConfig;
  preferences: AppPreferences;
  aiChatHistory: AIChatMessage[];
  quests: Quest[];
  penaltyQuests: Quest[];
  dayRecords: Record<number, DayRecord>;
  pendingNotifications: SystemNotification[];
}
