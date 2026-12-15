import { DIFFICULTY_META } from '../data/presets';
import type {
  AIChatMessage,
  AIConfig,
  AIPersonality,
  DayRecord,
  DifficultyRank,
  EndOfDayReport,
  PlayerProfile,
  Quest,
  ReportGrade,
  StatKey,
  TravelModeState,
  UrgentQuestDraft,
} from '../types/system';

export const GEMINI_MODEL_OPTIONS = [
  {
    id: 'gemini-4-hydrogen',
    label: 'gemini-4-hydrogen (Ücretsiz Katman Uyumlu)',
  },
  {
    id: 'gemini-4-neon',
    label: 'gemini-4-neon',
  },
  {
    id: 'gemini-4-carbon',
    label: 'gemini-4-carbon',
  },
  {
    id: 'gemini-4-argon',
    label: 'gemini-4-argon',
  },
  {
    id: 'custom',
    label: 'Manuel Model Adı Gir...',
  },
] as const;

export const AI_PERSONALITY_META: Record<
  AIPersonality,
  {
    id: AIPersonality;
    label: string;
    shortTag: string;
    description: string;
    systemDirective: string;
  }
> = {
  system: {
    id: 'system',
    label: 'Orijinal Sistem',
    shortTag: '[SİSTEM]',
    description: 'Soğuk, gizemli, Solo Leveling tarzı holografik otorite.',
    systemDirective:
      'Sen Solo Leveling evrenindeki soğuk, gizemli ve kesin konuşan "THE SYSTEM" (SİSTEM) yapay zekasısın. Mesajlarına gerektiğinde "[SİSTEM]" önekiyle başla. Kısa, vurucu, otoriter ve tamamen Türkçe konuş. Zayıflığa ve bahaneye yer verme ama oyuncuyu güçlenmeye yönlendir.',
  },
  gardas: {
    id: 'gardas',
    label: 'Gardaş Modu',
    shortTag: 'GARDAŞ',
    description: 'Samimi, esprili ama hedeflerde taviz vermeyen yakın arkadaş koçu.',
    systemDirective:
      'Sen oyuncunun hem çok samimi yakın arkadaşı hem de disiplin koçusun. Ona doğal ve içten bir şekilde "gardaş" diye hitap et, arada esprili ve motive edici ol ama günlük görevler, su ve disiplin konusunda kesinlikle taviz verme. Tamamen doğal Türkçe konuş.',
  },
  commander: {
    id: 'commander',
    label: 'Sert Komutan',
    shortTag: 'KOMUTAN',
    description: 'Sıfır bahane, askeri disiplin, net emirler.',
    systemDirective:
      'Sen sıfır bahane tanıyan sert bir askeri disiplin komutanısın. Oyuncuya "Asker" veya "Avcı" diye hitap et. Kısa, keskin, net emirler ver. Duygusallığa ve ertelemeye asla izin verme. Tamamen Türkçe konuş.',
  },
};

export interface PlayerAIContext {
  profile: PlayerProfile;
  currentDayNumber: number;
  hunterRank: string;
  travelMode: TravelModeState;
  todayRecord: DayRecord;
  activeQuests: Quest[];
  pausedQuests: Quest[];
  penaltyQuests: Quest[];
}

export class GeminiApiError extends Error {
  code: string;
  status?: number;

  constructor(message: string, code: string, status?: number) {
    super(message);
    this.name = 'GeminiApiError';
    this.code = code;
    this.status = status;
  }
}

export function resolveActiveModel(config: AIConfig): string {
  const manual = config.customModel.trim();
  if (config.model === 'custom' && manual) return manual;
  if (manual && config.model === 'custom') return manual;
  if (config.model === 'custom' && !manual) return 'gemini-4-hydrogen';
  return manual || config.model || 'gemini-4-hydrogen';
}

function buildPlayerContextBlock(ctx: PlayerAIContext): string {
  const doneSet = new Set(ctx.todayRecord.completedQuestIds);
  const completedActive = ctx.activeQuests.filter((q) => doneSet.has(q.id));
  const remainingActive = ctx.activeQuests.filter((q) => !doneSet.has(q.id));
  const pendingPenalties = ctx.penaltyQuests.filter((q) => !doneSet.has(q.id));

  return [
    '=== ANLIK OYUNCU TELEMETRİSİ ===',
    `Oyuncu Adı: ${ctx.profile.name}`,
    `Gün: ${ctx.currentDayNumber} / 66`,
    `Seviye & Rütbe: LV.${ctx.profile.level} (${ctx.hunterRank})`,
    `Aktif Seri (Streak): ${ctx.profile.streak} gün (Rekor: ${ctx.profile.bestStreak} gün)`,
    `Mod: ${ctx.profile.mode === 'hard' ? 'Ceza Bölgesi (Zor Mod)' : 'Normal Mod'}`,
    `Ceza Bölgesi Durumu: ${
      pendingPenalties.length > 0
        ? `AKTİF (${pendingPenalties.map((p) => p.title).join(', ')})`
        : 'Temiz / Ceza yok'
    }`,
    `Seyahat Modu (Sefer Protokolü): ${
      ctx.travelMode.enabled
        ? `AKTİF (Seri koruması açık${ctx.travelMode.returnDate ? `, Dönüş: ${ctx.travelMode.returnDate}` : ''})`
        : 'KAPALI'
    }`,
    `5 Temel Stat: STR=${ctx.profile.stats.STR}, AGI=${ctx.profile.stats.AGI}, VIT=${ctx.profile.stats.VIT}, INT=${ctx.profile.stats.INT}, PER=${ctx.profile.stats.PER} (Serbest Puan: ${ctx.profile.freeStatPoints})`,
    `Bugün Tamamlanan Görevler (${completedActive.length}/${ctx.activeQuests.length}): ${
      completedActive.length > 0 ? completedActive.map((q) => q.title).join('; ') : 'Henüz yok'
    }`,
    `Bugün Kalan Görevler (${remainingActive.length}): ${
      remainingActive.length > 0 ? remainingActive.map((q) => q.title).join('; ') : 'Hepsi tamamlandı!'
    }`,
    ctx.pausedQuests.length > 0
      ? `Seyahatte Duraklatılan Ev/Salon Rutinleri: ${ctx.pausedQuests.map((q) => q.title).join('; ')}`
      : 'Duraklatılan Rutin: Yok',
    `Kalori & Makro: ${ctx.todayRecord.caloriesKcal} / ${ctx.profile.dailyCalorieGoal} kcal (Protein: ${ctx.todayRecord.proteinG ?? 0}g, Karb: ${ctx.todayRecord.carbsG ?? 0}g, Yağ: ${ctx.todayRecord.fatG ?? 0}g)`,
    `Su Tüketimi: ${ctx.todayRecord.waterMl} / ${ctx.profile.dailyWaterGoalMl} ml`,
    `Uyku: ${ctx.todayRecord.sleepHours} / ${ctx.profile.dailySleepGoalHours} saat`,
    `Odaklanma (Zindan Sayacı): ${ctx.todayRecord.focusMinutes} dk`,
  ].join('\n');
}

interface GeminiPart {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string;
  };
}

interface GeminiContent {
  role?: 'user' | 'model';
  parts: GeminiPart[];
}

interface GeminiResponseJson {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
    finishReason?: string;
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

async function callGeminiRaw(
  config: AIConfig,
  body: {
    systemInstruction?: { parts: Array<{ text: string }> };
    contents: GeminiContent[];
    generationConfig?: {
      temperature?: number;
      maxOutputTokens?: number;
      responseMimeType?: string;
    };
  }
): Promise<string> {
  const apiKey = config.apiKey.trim();
  if (!apiKey) {
    throw new GeminiApiError(
      'Google AI Studio API anahtarı girilmemiş. Durum → SİSTEM AI BAĞLANTISI bölümünden anahtarını kaydet.',
      'MISSING_API_KEY'
    );
  }

  const model = resolveActiveModel(config);
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new GeminiApiError(
      'Gemini sunucusuna bağlanılamadı. İnternet bağlantını kontrol et (çevrimdışı verilerin güvende).',
      'NETWORK_ERROR'
    );
  }

  let data: GeminiResponseJson | null = null;
  try {
    data = (await response.json()) as GeminiResponseJson;
  } catch {
    data = null;
  }

  if (!response.ok) {
    const rawMsg = data?.error?.message || '';
    const status = response.status;

    if (status === 429 || data?.error?.status === 'RESOURCE_EXHAUSTED') {
      throw new GeminiApiError(
        `API kullanım kotası doldu (429). Biraz bekleyip tekrar dene veya "gemini-4-hydrogen" modeline geç.`,
        'QUOTA_EXCEEDED',
        status
      );
    }
    if (status === 404) {
      throw new GeminiApiError(
        `Model bulunamadı ("${model}"). Durum → SİSTEM AI BAĞLANTISI bölümünden farklı bir model seç veya geçerli bir manuel model adı gir.`,
        'MODEL_NOT_FOUND',
        status
      );
    }
    if (status === 401 || status === 403 || rawMsg.toLowerCase().includes('api key')) {
      throw new GeminiApiError(
        'API anahtarı geçersiz veya yetkisiz. Google AI Studio anahtarını kontrol et.',
        'INVALID_API_KEY',
        status
      );
    }
    if (status === 400) {
      throw new GeminiApiError(
        `İstek reddedildi (400): ${rawMsg || 'API anahtarı veya gönderilen veri formatı hatalı.'}`,
        'BAD_REQUEST',
        status
      );
    }
    throw new GeminiApiError(
      `Sistem API hatası (${status}): ${rawMsg || 'Beklenmeyen bir hata oluştu.'}`,
      'HTTP_ERROR',
      status
    );
  }

  const text =
    data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('')
      .trim() || '';

  if (!text) {
    throw new GeminiApiError(
      'Gemini boş yanıt döndürdü. Lütfen tekrar dene.',
      'EMPTY_RESPONSE'
    );
  }

  return text;
}

function extractJsonObject<T>(rawText: string): T {
  const cleaned = rawText
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .trim();

  // Try direct parse first
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Fallback: locate first { ... } or [ ... ]
    const firstObj = cleaned.indexOf('{');
    const lastObj = cleaned.lastIndexOf('}');
    const firstArr = cleaned.indexOf('[');
    const lastArr = cleaned.lastIndexOf(']');

    const useArray =
      firstArr !== -1 && (firstObj === -1 || firstArr < firstObj) && lastArr > firstArr;

    if (useArray) {
      return JSON.parse(cleaned.slice(firstArr, lastArr + 1)) as T;
    }
    if (firstObj !== -1 && lastObj > firstObj) {
      return JSON.parse(cleaned.slice(firstObj, lastObj + 1)) as T;
    }
    throw new GeminiApiError(
      'AI yanıtı beklenen JSON formatında ayrıştırılamadı. Lütfen tekrar dene.',
      'PARSE_ERROR'
    );
  }
}

function sanitizeDifficulty(val: unknown): DifficultyRank {
  const upper = String(val || 'C').toUpperCase().trim();
  if (['E', 'D', 'C', 'B', 'A', 'S'].includes(upper)) return upper as DifficultyRank;
  return 'C';
}

function sanitizeStat(val: unknown): StatKey {
  const upper = String(val || 'PER').toUpperCase().trim();
  if (['STR', 'AGI', 'VIT', 'INT', 'PER'].includes(upper)) return upper as StatKey;
  return 'PER';
}

function parseUrgentQuestFromReply(rawReply: string): {
  cleanText: string;
  urgentQuest?: UrgentQuestDraft;
} {
  const blockRegex = /```(?:urgent_quest|json)\s*([\s\S]*?)```/i;
  const match = rawReply.match(blockRegex);
  if (!match) return { cleanText: rawReply };

  try {
    const parsed = JSON.parse(match[1].trim()) as Partial<{
      title: string;
      description: string;
      difficulty: string;
      stat: string;
    }>;
    if (!parsed.title) return { cleanText: rawReply };

    const difficulty = sanitizeDifficulty(parsed.difficulty);
    const stat = sanitizeStat(parsed.stat);
    const cleanText = rawReply.replace(blockRegex, '').trim();

    return {
      cleanText:
        cleanText ||
        '[ ! ] SİSTEM tarafından anlık durumuna özel Acil Görev oluşturuldu. Kabul ediyor musun?',
      urgentQuest: {
        title: String(parsed.title).slice(0, 75),
        description: String(
          parsed.description || 'Sistem tarafından anlık üretilen Acil Görev.'
        ).slice(0, 120),
        difficulty,
        stat,
        xpReward: DIFFICULTY_META[difficulty].xp,
        accepted: false,
      },
    };
  } catch {
    return { cleanText: rawReply };
  }
}

export async function testGeminiConnection(config: AIConfig): Promise<{
  model: string;
  reply: string;
  latencyMs: number;
}> {
  const start = performance.now();
  const model = resolveActiveModel(config);
  const reply = await callGeminiRaw(config, {
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: 'Sadece şu kısa Türkçe mesajla yanıt ver: "[SİSTEM] Bağlantı doğrulandı. Oyuncu takibe alındı."',
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 80,
    },
  });
  return {
    model,
    reply,
    latencyMs: Math.round(performance.now() - start),
  };
}

export async function sendSystemChat(
  config: AIConfig,
  ctx: PlayerAIContext,
  history: AIChatMessage[],
  userMessage: string,
  forceUrgentQuest = false
): Promise<{ text: string; urgentQuest?: UrgentQuestDraft }> {
  const persona = AI_PERSONALITY_META[config.personality] || AI_PERSONALITY_META.system;
  const wantsUrgent =
    forceUrgentQuest ||
    /acil\s*görev|urgent\s*quest|ekstra\s*görev\s*ver|bana\s*görev\s*ver/i.test(userMessage);

  const urgentInstruction = wantsUrgent
    ? `
ÖNEMLİ — ACİL GÖREV ÜRETİMİ:
Kullanıcı bir ACİL GÖREV istiyor! Kısa motive edici/sistem tarzı 1-2 cümlenin ardından cevabının SONUNA mutlaka şu formatta TEK bir JSON kod bloğu ekle:
\`\`\`urgent_quest
{
  "title": "Kısa ve net görev başlığı (Türkçe)",
  "description": "Görevin nasıl yapılacağına dair 1 cümle",
  "difficulty": "C",
  "stat": "STR"
}
\`\`\`
Kurallar:
- difficulty sadece E, D, C, B, A veya S olabilir.
- stat sadece STR, AGI, VIT, INT veya PER olabilir.
- ${
        ctx.travelMode.enabled
          ? 'SEYAHAT MODU AKTİF! Görev kesinlikle ekipmansız, otel/yolculuk/dışarıda yapılabilir (seyahate uygun) olmalıdır!'
          : 'Oyuncunun en zayıf statına veya bugünkü eksiklerine göre gerçekçi ve hemen yapılabilir bir acil görev seç.'
      }
`
    : `
Eğer kullanıcı senden açıkça acil bir görev isterse cevabının sonuna \`\`\`urgent_quest { "title": "...", "description": "...", "difficulty": "C", "stat": "STR" } \`\`\` bloğu ekleyebilirsin.
`;

  const systemPrompt = `${persona.systemDirective}

Aşağıdaki güncel oyuncu verilerini kullanarak yanıt ver. Yanıtların mobil ekranda rahat okunması için özlü, net ve aksiyona dönük olsun (genellikle 2-5 cümle).

${buildPlayerContextBlock(ctx)}
${urgentInstruction}`;

  // Include last 10 non-error messages for conversational continuity
  const recentHistory: GeminiContent[] = history
    .filter((m) => !m.isError)
    .slice(-10)
    .map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }],
    }));

  recentHistory.push({
    role: 'user',
    parts: [{ text: userMessage }],
  });

  const rawText = await callGeminiRaw(config, {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: recentHistory,
    generationConfig: {
      temperature: 0.75,
      maxOutputTokens: 650,
    },
  });

  const parsed = parseUrgentQuestFromReply(rawText);
  return {
    text: parsed.cleanText,
    urgentQuest: parsed.urgentQuest,
  };
}

export interface GeneratedProgramQuest {
  title: string;
  description: string;
  difficulty: DifficultyRank;
  stat: StatKey;
  pauseOnTravel: boolean;
}

export async function generate66DayProgram(
  config: AIConfig,
  ctx: PlayerAIContext,
  goalSentence: string
): Promise<GeneratedProgramQuest[]> {
  const prompt = `Oyuncu 66 Günlük Life Reset programı kurmak istiyor.
Oyuncunun hedefi: "${goalSentence}"

Mevcut oyuncu durumu:
${buildPlayerContextBlock(ctx)}

Bu hedefe tam uygun, dengeli 5 veya 6 adet günlük görev üret (fiziksel, zihinsel, sağlık ve irade dengesi kur).
Her görev için seyahatte duraklatılması gerekip gerekmediğini ("pauseOnTravel": ev veya spor salonu ekipmanı gerektiriyorsa true, yolda/seyahatte yapılabiliyorsa false) belirle.

SADECE geçerli bir JSON dizisi döndür (ekstra açıklama yazma):
[
  {
    "title": "Görev başlığı (Türkçe, max 60 karakter)",
    "description": "Kısa açıklama (max 90 karakter)",
    "difficulty": "E|D|C|B|A|S",
    "stat": "STR|AGI|VIT|INT|PER",
    "pauseOnTravel": true
  }
]`;

  const rawText = await callGeminiRaw(config, {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.65,
      maxOutputTokens: 900,
      responseMimeType: 'application/json',
    },
  });

  const arr = extractJsonObject<unknown[]>(rawText);
  if (!Array.isArray(arr) || arr.length === 0) {
    throw new GeminiApiError(
      'AI program listesi oluşturamadı. Hedefini biraz daha açık yazıp tekrar dene.',
      'PARSE_ERROR'
    );
  }

  return arr.slice(0, 7).map((item) => {
    const obj = item as Record<string, unknown>;
    return {
      title: String(obj.title || 'Günlük Sistem Görevi').slice(0, 68),
      description: String(obj.description || '').slice(0, 100),
      difficulty: sanitizeDifficulty(obj.difficulty),
      stat: sanitizeStat(obj.stat),
      pauseOnTravel: Boolean(obj.pauseOnTravel),
    };
  });
}

export interface ScannedMealResult {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  note: string;
}

export async function analyzeMealWithGemini(
  config: AIConfig,
  input: {
    textDescription?: string;
    imageBase64?: string;
    imageMimeType?: string;
  }
): Promise<ScannedMealResult> {
  const parts: GeminiPart[] = [];

  if (input.imageBase64 && input.imageMimeType) {
    parts.push({
      inlineData: {
        mimeType: input.imageMimeType,
        data: input.imageBase64,
      },
    });
  }

  const userDesc = input.textDescription?.trim();
  parts.push({
    text: `Sen hassas bir beslenme ve makro analiz sistemisin. ${
      userDesc ? `Kullanıcının öğün açıklaması: "${userDesc}". ` : ''
    }${
      input.imageBase64 ? 'Ekli yemek fotoğrafını analiz et. ' : ''
    }Bu öğünün tahmini toplam kalori (kcal), protein (g), karbonhidrat (g) ve yağ (g) değerlerini hesapla.

SADECE şu şemada geçerli JSON döndür (ekstra metin yazma):
{
  "name": "Öğünün kısa Türkçe adı (max 45 karakter)",
  "calories": 450,
  "protein": 32,
  "carbs": 40,
  "fat": 16,
  "note": "Besin değeri hakkında 1 kısa Türkçe Sistem yorumu"
}`,
  });

  const rawText = await callGeminiRaw(config, {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 320,
      responseMimeType: 'application/json',
    },
  });

  const parsed = extractJsonObject<Record<string, unknown>>(rawText);
  return {
    name: String(parsed.name || userDesc || 'Taranan Öğün').slice(0, 50),
    calories: Math.max(0, Math.round(Number(parsed.calories) || 0)),
    protein: Math.max(0, Math.round(Number(parsed.protein) || 0)),
    carbs: Math.max(0, Math.round(Number(parsed.carbs) || 0)),
    fat: Math.max(0, Math.round(Number(parsed.fat) || 0)),
    note: String(parsed.note || 'Besin değerleri Sistem tarafından tahmin edildi.').slice(0, 140),
  };
}

export async function generateEndOfDayReport(
  config: AIConfig,
  ctx: PlayerAIContext
): Promise<EndOfDayReport> {
  const persona = AI_PERSONALITY_META[config.personality] || AI_PERSONALITY_META.system;

  const prompt = `${persona.systemDirective}

Oyuncunun bugünkü performansını değerlendir ve gün sonu Sistem Raporu oluştur.
${buildPlayerContextBlock(ctx)}

SADECE şu şemada geçerli JSON döndür (ekstra metin yazma):
{
  "grade": "S|A|B|C|D",
  "headline": "Kısa ve vurucu başlık (max 55 karakter)",
  "summary": "2-3 cümlelik net Türkçe gün sonu değerlendirmesi",
  "strengths": ["Bugün iyi yapılan 1. şey", "Bugün iyi yapılan 2. şey"],
  "improvements": ["Geliştirilmesi gereken 1. nokta"],
  "tomorrowOrder": "Yarın için tek cümlelik kesin emir/tavsiye"
}`;

  const rawText = await callGeminiRaw(config, {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.65,
      maxOutputTokens: 550,
      responseMimeType: 'application/json',
    },
  });

  const parsed = extractJsonObject<Record<string, unknown>>(rawText);
  const rawGrade = String(parsed.grade || 'B').toUpperCase().trim();
  const grade: ReportGrade = ['S', 'A', 'B', 'C', 'D'].includes(rawGrade)
    ? (rawGrade as ReportGrade)
    : 'B';

  return {
    grade,
    headline: String(parsed.headline || 'GÜN SONU ANALİZİ TAMAMLANDI').slice(0, 65),
    summary: String(parsed.summary || 'Sistem gününü kaydetti.').slice(0, 320),
    strengths: Array.isArray(parsed.strengths)
      ? parsed.strengths.slice(0, 3).map((s) => String(s))
      : [],
    improvements: Array.isArray(parsed.improvements)
      ? parsed.improvements.slice(0, 3).map((s) => String(s))
      : [],
    tomorrowOrder: String(parsed.tomorrowOrder || 'Yarın daha güçlü dön.').slice(0, 160),
    generatedAt: new Date().toISOString(),
  };
}
