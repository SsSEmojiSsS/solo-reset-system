import type { DifficultyRank, Quest, StatKey } from '../types/system';

export const STAT_META: Record<
  StatKey,
  {
    code: StatKey;
    label: string;
    shortDesc: string;
    color: string;
    bgClass: string;
    borderClass: string;
    textClass: string;
  }
> = {
  STR: {
    code: 'STR',
    label: 'Güç',
    shortDesc: 'Fiziksel kuvvet ve direnç antrenmanı',
    color: '#f97316',
    bgClass: 'bg-orange-500/15',
    borderClass: 'border-orange-400/40',
    textClass: 'text-orange-300',
  },
  AGI: {
    code: 'AGI',
    label: 'Çeviklik',
    shortDesc: 'Kardiyo, yürüyüş, hız ve çeviklik',
    color: '#00d4ff',
    bgClass: 'bg-cyan-500/15',
    borderClass: 'border-cyan-400/40',
    textClass: 'text-cyan-300',
  },
  VIT: {
    code: 'VIT',
    label: 'Dayanıklılık',
    shortDesc: 'Su, uyku, sağlıklı beslenme ve yenilenme',
    color: '#10b981',
    bgClass: 'bg-emerald-500/15',
    borderClass: 'border-emerald-400/40',
    textClass: 'text-emerald-300',
  },
  INT: {
    code: 'INT',
    label: 'Zeka',
    shortDesc: 'Derin çalışma, okuma ve beceri geliştirme',
    color: '#3b82f6',
    bgClass: 'bg-blue-500/15',
    borderClass: 'border-blue-400/40',
    textClass: 'text-blue-300',
  },
  PER: {
    code: 'PER',
    label: 'İrade',
    shortDesc: 'Disiplin, odak, meditasyon ve öz kontrol',
    color: '#8b5cf6',
    bgClass: 'bg-violet-500/15',
    borderClass: 'border-violet-400/40',
    textClass: 'text-violet-300',
  },
};

export const DIFFICULTY_META: Record<
  DifficultyRank,
  {
    rank: DifficultyRank;
    xp: number;
    statGain: number;
    badgeClass: string;
    label: string;
  }
> = {
  E: {
    rank: 'E',
    xp: 25,
    statGain: 1,
    badgeClass: 'bg-slate-700/70 text-slate-200 border-slate-400/50',
    label: 'Başlangıç',
  },
  D: {
    rank: 'D',
    xp: 45,
    statGain: 1,
    badgeClass: 'bg-emerald-950/80 text-emerald-300 border-emerald-400/50',
    label: 'Temel',
  },
  C: {
    rank: 'C',
    xp: 75,
    statGain: 2,
    badgeClass: 'bg-cyan-950/80 text-cyan-300 border-cyan-400/60',
    label: 'Orta',
  },
  B: {
    rank: 'B',
    xp: 115,
    statGain: 2,
    badgeClass: 'bg-blue-950/80 text-blue-300 border-blue-400/60',
    label: 'İleri',
  },
  A: {
    rank: 'A',
    xp: 170,
    statGain: 3,
    badgeClass: 'bg-amber-950/80 text-amber-300 border-amber-400/60',
    label: 'Usta',
  },
  S: {
    rank: 'S',
    xp: 250,
    statGain: 4,
    badgeClass: 'bg-violet-950/90 text-violet-200 border-violet-400/80',
    label: 'Hükümdar',
  },
};

export interface PresetQuestTemplate {
  key: string;
  title: string;
  description: string;
  difficulty: DifficultyRank;
  stat: StatKey;
  defaultSelected: boolean;
  pauseOnTravel?: boolean;
}

export const STARTER_QUEST_PRESETS: PresetQuestTemplate[] = [
  {
    key: 'pushups',
    title: 'Güç Antrenmanı (Şınav / Ağırlık)',
    description: 'En az 30 dk kuvvet egzersizi veya 50+ şınav tamamla',
    difficulty: 'C',
    stat: 'STR',
    defaultSelected: true,
    pauseOnTravel: true,
  },
  {
    key: 'cardio',
    title: '10.000 Adım veya 30 Dk Koşu',
    description: 'Günlük hareket ve çeviklik kotasını doldur',
    difficulty: 'D',
    stat: 'AGI',
    defaultSelected: true,
    pauseOnTravel: false,
  },
  {
    key: 'water',
    title: 'Günlük Su Hedefini Tamamla',
    description: 'Belirlediğin su miktarına ulaş ve hidratasyonu koru',
    difficulty: 'E',
    stat: 'VIT',
    defaultSelected: true,
    pauseOnTravel: false,
  },
  {
    key: 'deepwork',
    title: '45 Dk Derin Odaklanma (Dikkat Dağıtıcısız)',
    description: 'Telefonu bırak, tek bir hedefe tam odaklan',
    difficulty: 'B',
    stat: 'INT',
    defaultSelected: true,
    pauseOnTravel: true,
  },
  {
    key: 'reading',
    title: '20 Sayfa Kitap / Teknik Okuma',
    description: 'Zihnini her gün yeni bilgiyle keskinleştir',
    difficulty: 'D',
    stat: 'INT',
    defaultSelected: false,
    pauseOnTravel: false,
  },
  {
    key: 'nodopamine',
    title: 'Şekersiz & Temiz Beslenme',
    description: 'İşlenmiş şeker ve abur cuburdan tamamen uzak dur',
    difficulty: 'C',
    stat: 'VIT',
    defaultSelected: false,
    pauseOnTravel: true,
  },
  {
    key: 'willpower',
    title: '10 Dk Meditasyon / Soğuk Duş',
    description: 'Zihinsel dayanıklılığı ve iradeyi güçlendir',
    difficulty: 'C',
    stat: 'PER',
    defaultSelected: true,
    pauseOnTravel: true,
  },
  {
    key: 'sleep',
    title: 'Gece 00:00 Öncesi Uyku Hazırlığı',
    description: 'Ekranı kapat ve kaliteli uykuyla HP yenile',
    difficulty: 'D',
    stat: 'PER',
    defaultSelected: false,
    pauseOnTravel: true,
  },
];

export const EXPEDITION_QUEST_PRESETS: Array<Omit<Quest, 'id' | 'createdAt'>> = [
  {
    title: '10.000 Adım / Şehri Keşfet',
    description: 'Seyahatte hareketli kal ve keşif temposunu koru',
    difficulty: 'D',
    xpReward: 45,
    stat: 'AGI',
    isExpedition: true,
    pauseOnTravel: false,
  },
  {
    title: '2.5L Su İç (Sefer Hidratasyonu)',
    description: 'Yolda ve uçuşlarda vücut direncini yüksek tut',
    difficulty: 'E',
    xpReward: 25,
    stat: 'VIT',
    isExpedition: true,
    pauseOnTravel: false,
  },
  {
    title: '10 Dk Mobilite / Esneme',
    description: 'Otel odasında veya mola anında ekipmansız esneme',
    difficulty: 'E',
    xpReward: 25,
    stat: 'STR',
    isExpedition: true,
    pauseOnTravel: false,
  },
];

export const PENALTY_QUEST_POOL: Omit<Quest, 'id' | 'createdAt'>[] = [
  {
    title: 'CEZA: +50 Şınav & +20 Dk Ekstra Odaklanma',
    description: 'Ceza Bölgesi hayatta kalma görevi — gün bitmeden tamamla!',
    difficulty: 'A',
    xpReward: 120,
    stat: 'PER',
    isPenalty: true,
  },
  {
    title: 'CEZA: 5 Km Hızlı Yürüyüş & Dijital Detoks (1 Saat)',
    description: 'Kaçırılan günün bedelini öde ve iradeni yeniden kur.',
    difficulty: 'A',
    xpReward: 120,
    stat: 'AGI',
    isPenalty: true,
  },
  {
    title: 'CEZA: 100 Squat + 30 Dk Kesintisiz Çalışma',
    description: 'Sistem affetmez. Fiziksel ve zihinsel sınırını zorla.',
    difficulty: 'A',
    xpReward: 130,
    stat: 'STR',
    isPenalty: true,
  },
];

export const PHASES = [
  {
    id: 1,
    title: 'FAZ 1 // E-C UYANIŞ',
    subtitle: 'Alışkanlık Temeli & İlk Zindanlar',
    startDay: 1,
    endDay: 22,
    accent: 'cyan' as const,
    rankRange: 'E → C RANK',
  },
  {
    id: 2,
    title: 'FAZ 2 // B-A YÜKSELİŞ',
    subtitle: 'Disiplin Otomasyonu & Yüksek Baskı',
    startDay: 23,
    endDay: 44,
    accent: 'blue' as const,
    rankRange: 'B → A RANK',
  },
  {
    id: 3,
    title: 'FAZ 3 // S-RANK & GÖLGE HÜKÜMDARI',
    subtitle: 'Tam Dönüşüm & Sınırları Aşma',
    startDay: 45,
    endDay: 66,
    accent: 'purple' as const,
    rankRange: 'S-RANK → HÜKÜMDAR',
  },
];
