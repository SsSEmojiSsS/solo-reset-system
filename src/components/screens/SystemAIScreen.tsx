import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Cpu,
  Flame,
  Loader2,
  Plane,
  Send,
  Sparkles,
  Terminal,
  Trash2,
  Wand2,
  Zap,
} from 'lucide-react';
import { useSystem } from '../../context/SystemContext';
import { DIFFICULTY_META, STAT_META } from '../../data/presets';
import {
  AI_PERSONALITY_META,
  GeminiApiError,
  generate66DayProgram,
  resolveActiveModel,
  sendSystemChat,
  type GeneratedProgramQuest,
  type PlayerAIContext,
} from '../../services/geminiService';
import type { AIChatMessage, AIPersonality } from '../../types/system';
import { createQuestId, getActiveDailyQuests } from '../../utils/gameLogic';
import { SystemPanel } from '../ui/SystemPanel';

const PERSONALITIES: AIPersonality[] = ['system', 'gardas', 'commander'];

const QUICK_PROMPTS = [
  'Bugünkü durumumu analiz et',
  'En zayıf statımı nasıl yükseltirim?',
  'Bana acil görev ver',
  'Motivasyon ve strateji ver',
];

export const SystemAIScreen: React.FC = () => {
  const {
    state,
    currentDayNumber,
    todayRecord,
    hunterRankInfo,
    updateAIConfig,
    appendChatMessages,
    clearChatHistory,
    acceptUrgentQuest,
    applyGeneratedProgram,
    pushNotification,
  } = useSystem();

  const { profile, quests, penaltyQuests, travelMode, aiConfig, aiChatHistory } = state;

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  // 66-Day AI Program Generator state
  const [programOpen, setProgramOpen] = useState(false);
  const [goalSentence, setGoalSentence] = useState('');
  const [generatingProgram, setGeneratingProgram] = useState(false);
  const [generatedQuests, setGeneratedQuests] = useState<GeneratedProgramQuest[] | null>(null);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const activeQuests = useMemo(
    () => getActiveDailyQuests(quests, travelMode.enabled),
    [quests, travelMode.enabled]
  );

  const pausedQuests = useMemo(
    () => (travelMode.enabled ? quests.filter((q) => q.pauseOnTravel) : []),
    [quests, travelMode.enabled]
  );

  const completedToday = useMemo(
    () => activeQuests.filter((q) => todayRecord.completedQuestIds.includes(q.id)).length,
    [activeQuests, todayRecord.completedQuestIds]
  );

  const playerContext = useMemo<PlayerAIContext>(
    () => ({
      profile,
      currentDayNumber,
      hunterRank: hunterRankInfo.rank,
      travelMode,
      todayRecord,
      activeQuests,
      pausedQuests,
      penaltyQuests,
    }),
    [
      profile,
      currentDayNumber,
      hunterRankInfo.rank,
      travelMode,
      todayRecord,
      activeQuests,
      pausedQuests,
      penaltyQuests,
    ]
  );

  const hasApiKey = Boolean(aiConfig.apiKey.trim());
  const activePersona = AI_PERSONALITY_META[aiConfig.personality] || AI_PERSONALITY_META.system;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [aiChatHistory.length, sending]);

  const handleSend = async (textOverride?: string, forceUrgent = false) => {
    const content = (textOverride ?? input).trim();
    if (!content || sending) return;

    const nowLabel = new Date().toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMsg: AIChatMessage = {
      id: createQuestId('u'),
      role: 'user',
      text: content,
      timestamp: nowLabel,
    };

    appendChatMessages([userMsg]);
    if (!textOverride) setInput('');
    setSending(true);

    try {
      const result = await sendSystemChat(
        aiConfig,
        playerContext,
        aiChatHistory,
        content,
        forceUrgent
      );
      const replyMsg: AIChatMessage = {
        id: createQuestId('ai'),
        role: 'system',
        text: result.text,
        timestamp: new Date().toLocaleTimeString('tr-TR', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        personality: aiConfig.personality,
        urgentQuest: result.urgentQuest,
      };
      appendChatMessages([replyMsg]);
    } catch (err) {
      const errorText =
        err instanceof GeminiApiError
          ? err.message
          : 'Gemini AI ile iletişim kurulurken beklenmeyen bir hata oluştu.';

      appendChatMessages([
        {
          id: createQuestId('err'),
          role: 'system',
          text: `[ ! ] SİSTEM UYARISI\n${errorText}`,
          timestamp: nowLabel,
          isError: true,
        },
      ]);

      pushNotification({
        variant: 'penalty',
        header: '[ ! ] SİSTEM AI HATASI',
        title: 'BAĞLANTI GERÇEKLEŞMEDİ',
        message: errorText,
        ctaLabel: 'ANLADIM',
      });
    } finally {
      setSending(false);
    }
  };

  const handleGenerateProgram = async () => {
    const goal = goalSentence.trim();
    if (!goal || generatingProgram) return;
    setGeneratingProgram(true);
    setGeneratedQuests(null);

    try {
      const list = await generate66DayProgram(aiConfig, playerContext, goal);
      setGeneratedQuests(list);
    } catch (err) {
      const errorText =
        err instanceof GeminiApiError
          ? err.message
          : '66 günlük program üretilirken bir hata oluştu.';
      pushNotification({
        variant: 'penalty',
        header: '[ ! ] PROGRAM HATASI',
        title: 'SİSTEM PROGRAMI OLUŞTURAMADI',
        message: errorText,
        ctaLabel: 'TAMAM',
      });
    } finally {
      setGeneratingProgram(false);
    }
  };

  return (
    <div className="flex flex-col space-y-3.5 pb-6">
      {/* HEADER + PERSONALITY SELECTOR */}
      <SystemPanel variant="purple" innerClassName="p-3.5 scanlines">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded border border-violet-400/70 bg-violet-500/20 shadow-[0_0_16px_rgba(139,92,246,0.45)]">
              <Bot className="h-5 w-5 text-violet-200" />
            </div>
            <div>
              <p className="font-mono-tech text-[10px] tracking-[0.12em] text-violet-300">
                [ GEMINI REST · {resolveActiveModel(aiConfig)} ]
              </p>
              <h1 className="font-display text-base font-black tracking-wider text-white uppercase">
                SİSTEM AI KOÇU
              </h1>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-xs border px-2 py-0.5 font-mono-tech text-[9px] font-bold uppercase ${
              hasApiKey
                ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200'
                : 'border-amber-400/70 bg-amber-500/15 text-amber-200'
            }`}
          >
            <Cpu className="h-2.5 w-2.5" />
            {hasApiKey ? 'HAZIR' : 'ANAHTAR EKSİK'}
          </span>
        </div>

        {/* 3 AI Personality Modes */}
        <div className="mt-3">
          <span className="block font-mono-tech text-[9px] tracking-[0.16em] text-slate-400 uppercase">
            SİSTEM KİŞİLİK MODU
          </span>
          <div className="mt-1.5 grid grid-cols-3 gap-1.5">
            {PERSONALITIES.map((pid) => {
              const p = AI_PERSONALITY_META[pid];
              const active = aiConfig.personality === pid;
              return (
                <button
                  key={pid}
                  type="button"
                  onClick={() => updateAIConfig({ personality: pid })}
                  className={`rounded-xs border px-2 py-1.5 text-center font-display text-[10px] font-extrabold tracking-wider uppercase transition ${
                    active
                      ? 'border-violet-300 bg-violet-500/35 text-white shadow-[0_0_12px_rgba(139,92,246,0.45)]'
                      : 'border-slate-700 bg-slate-950/75 text-slate-400 hover:border-violet-500/50'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-[10px] text-violet-200/80">{activePersona.description}</p>
        </div>

        {/* Live Context Telemetry Snapshot */}
        <div className="mt-2.5 grid grid-cols-4 gap-1 rounded border border-white/10 bg-black/40 p-2 font-mono-tech text-[9.5px]">
          <div>
            <span className="text-slate-500">GÜN</span>
            <div className="font-bold text-cyan-200">{currentDayNumber}/66</div>
          </div>
          <div>
            <span className="text-slate-500">GÖREV</span>
            <div className="font-bold text-white">
              {completedToday}/{activeQuests.length}
            </div>
          </div>
          <div>
            <span className="text-slate-500">SU / KCAL</span>
            <div className="truncate font-bold text-cyan-300">
              {(todayRecord.waterMl / 1000).toFixed(1)}L·{todayRecord.caloriesKcal}
            </div>
          </div>
          <div>
            <span className="text-slate-500">SEFER</span>
            <div
              className={`font-bold ${
                travelMode.enabled ? 'text-teal-300' : 'text-slate-400'
              }`}
            >
              {travelMode.enabled ? 'AKTİF' : 'KAPALI'}
            </div>
          </div>
        </div>

        {!hasApiKey && (
          <div className="mt-2.5 flex items-start gap-2 rounded border border-amber-400/50 bg-amber-950/40 px-2.5 py-2 text-[11px] text-amber-100">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span>
              Canlı Gemini yanıtları için <strong>Durum → SİSTEM AI BAĞLANTISI</strong> bölümünden
              API anahtarını gir.
            </span>
          </div>
        )}
      </SystemPanel>

      {/* QUICK ACTION BAR: URGENT QUEST + 66-DAY GENERATOR TOGGLE */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={sending}
          onClick={() =>
            handleSend(
              travelMode.enabled
                ? 'Bana Seyahat Modu için ekipmansız bir acil görev ver.'
                : 'Bana şu anki durumuma uygun bir acil görev ver.',
              true
            )
          }
          className="flex items-center justify-center gap-1.5 chamfer-sm border border-fuchsia-400/80 bg-fuchsia-500/20 py-2.5 font-display text-[11px] font-extrabold tracking-wider text-fuchsia-100 uppercase shadow-[0_0_14px_rgba(217,70,239,0.28)] hover:bg-fuchsia-500/35 disabled:opacity-50 active:scale-95"
        >
          <Zap className="h-3.5 w-3.5 text-fuchsia-300" />
          Acil Görev İste
        </button>

        <button
          type="button"
          onClick={() => setProgramOpen((o) => !o)}
          className="flex items-center justify-center gap-1.5 chamfer-sm border border-cyan-400/80 bg-cyan-500/20 py-2.5 font-display text-[11px] font-extrabold tracking-wider text-cyan-100 uppercase shadow-[0_0_14px_rgba(0,212,255,0.22)] hover:bg-cyan-500/35 active:scale-95"
        >
          <Wand2 className="h-3.5 w-3.5 text-cyan-300" />
          66 Gün Program Kur
          {programOpen ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {/* 66-DAY AI PROGRAM GENERATOR PANEL */}
      {programOpen && (
        <SystemPanel variant="cyan" innerClassName="p-3.5 space-y-3 animate-system-boot">
          <div className="flex items-center gap-2">
            <Wand2 className="h-4 w-4 text-cyan-300" />
            <div>
              <h2 className="font-display text-xs font-black tracking-[0.14em] text-cyan-200 uppercase">
                AI 66 GÜNLÜK PROGRAM OLUŞTURUCU
              </h2>
              <p className="text-[10px] text-slate-400">
                Hedefini tek cümleyle yaz; Sistem sana özel dengeli görev listesi ve seyahat
                duraklatma ayarlarını çıkarsın.
              </p>
            </div>
          </div>

          <textarea
            rows={2}
            value={goalSentence}
            onChange={(e) => setGoalSentence(e.target.value)}
            placeholder="Örn: 66 günde yağ yakıp fit olmak, her gün 1 saat yazılım çalışmak ve 07:00'de uyanmak istiyorum."
            className="w-full resize-none rounded border border-cyan-500/40 bg-slate-950/90 p-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-300"
          />

          <button
            type="button"
            disabled={generatingProgram || !goalSentence.trim()}
            onClick={handleGenerateProgram}
            className="flex w-full items-center justify-center gap-2 chamfer-sm border border-cyan-300 bg-cyan-500/25 py-2 font-display text-xs font-extrabold tracking-[0.14em] text-cyan-100 uppercase hover:bg-cyan-500/35 disabled:opacity-45 active:scale-95"
          >
            {generatingProgram ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Sistem Programı Hesaplıyor...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Sistem Programı Kur
              </>
            )}
          </button>

          {generatedQuests && generatedQuests.length > 0 && (
            <div className="space-y-2 border-t border-cyan-500/25 pt-3">
              <p className="font-mono-tech text-[10px] font-bold tracking-wider text-cyan-300 uppercase">
                ÜRETİLEN PROGRAM ({generatedQuests.length} GÖREV)
              </p>
              <div className="max-h-[210px] space-y-1.5 overflow-y-auto pr-1">
                {generatedQuests.map((gq, idx) => {
                  const diff = DIFFICULTY_META[gq.difficulty];
                  const stat = STAT_META[gq.stat];
                  return (
                    <div
                      key={idx}
                      className="rounded border border-cyan-500/30 bg-slate-950/80 p-2.5"
                    >
                      <p className="text-xs font-semibold text-white">{gq.title}</p>
                      {gq.description && (
                        <p className="mt-0.5 text-[10px] text-slate-400">{gq.description}</p>
                      )}
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-xs border px-1.5 py-0.5 font-mono-tech text-[9px] font-bold ${diff.badgeClass}`}
                        >
                          {gq.difficulty}-RANK
                        </span>
                        <span
                          className={`rounded-xs border px-1.5 py-0.5 font-mono-tech text-[9px] font-bold ${stat.bgClass} ${stat.borderClass} ${stat.textClass}`}
                        >
                          {stat.code}
                        </span>
                        <span className="font-mono-tech text-[9.5px] font-bold text-cyan-300">
                          +{diff.xp} XP
                        </span>
                        {gq.pauseOnTravel && (
                          <span className="inline-flex items-center gap-0.5 rounded-xs border border-teal-500/40 bg-teal-950/40 px-1.5 py-0.5 font-mono-tech text-[9px] text-teal-200">
                            <Plane className="h-2.5 w-2.5" />
                            Seyahatte Duraklar
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    applyGeneratedProgram(generatedQuests, 'append');
                    setGeneratedQuests(null);
                    setGoalSentence('');
                    setProgramOpen(false);
                  }}
                  className="chamfer-sm border border-cyan-300 bg-cyan-500/25 py-2 font-display text-[10px] font-extrabold tracking-wider text-cyan-100 uppercase hover:bg-cyan-500/35"
                >
                  Mevcuta Ekle
                </button>
                <button
                  type="button"
                  onClick={() => {
                    applyGeneratedProgram(generatedQuests, 'replace');
                    setGeneratedQuests(null);
                    setGoalSentence('');
                    setProgramOpen(false);
                  }}
                  className="chamfer-sm border border-violet-400 bg-violet-500/25 py-2 font-display text-[10px] font-extrabold tracking-wider text-violet-100 uppercase hover:bg-violet-500/35"
                >
                  Listeyi Yenile
                </button>
              </div>
            </div>
          )}
        </SystemPanel>
      )}

      {/* CHAT FEED */}
      <SystemPanel variant="cyan" innerClassName="p-3 flex flex-col">
        <div className="mb-2 flex items-center justify-between border-b border-cyan-500/20 pb-2">
          <div className="flex items-center gap-1.5">
            <Terminal className="h-3.5 w-3.5 text-cyan-400" />
            <span className="font-mono-tech text-[10px] tracking-[0.14em] text-cyan-300 uppercase">
              HOLOGRAFİK SİSTEM TERMİNALİ
            </span>
          </div>
          {aiChatHistory.length > 0 && (
            <button
              type="button"
              onClick={clearChatHistory}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono-tech text-[9.5px] text-slate-400 hover:bg-red-500/15 hover:text-red-300"
            >
              <Trash2 className="h-3 w-3" />
              Sohbeti Temizle
            </button>
          )}
        </div>

        <div className="max-h-[270px] min-h-[180px] space-y-2.5 overflow-y-auto pr-1">
          {aiChatHistory.length === 0 && (
            <div className="rounded border border-violet-400/35 bg-slate-950/85 p-3 text-xs leading-relaxed text-slate-300">
              <span className="font-display font-extrabold text-violet-300">
                {activePersona.shortTag}{' '}
              </span>
              Hoş geldin {profile.name}. Gün {currentDayNumber}/66 verilerin, 5 stat değerin,
              {travelMode.enabled ? ' aktif Seyahat Modun,' : ''} kalori ve su takibin canlı olarak
              Sistem&apos;e bağlı. Bir soru sor ya da <strong>Acil Görev İste</strong>!
            </div>
          )}

          {aiChatHistory.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[92%] rounded border px-3 py-2 text-xs leading-relaxed whitespace-pre-line ${
                  msg.isError
                    ? 'border-red-500/65 bg-red-950/50 text-red-100'
                    : msg.role === 'user'
                    ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-50'
                    : 'border-violet-400/40 bg-slate-950/90 text-slate-200'
                }`}
              >
                {msg.text}
              </div>

              {/* DYNAMIC URGENT QUEST CARD */}
              {msg.urgentQuest && (
                <div className="mt-2 w-full max-w-[95%] animate-system-boot">
                  <div className="chamfer-sm border border-fuchsia-400/80 bg-gradient-to-br from-fuchsia-950/80 via-[#120624] to-violet-950/80 p-3 shadow-[0_0_18px_rgba(217,70,239,0.3)]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-display text-[10px] font-black tracking-[0.16em] text-fuchsia-300 uppercase">
                        <Flame className="h-3.5 w-3.5 text-fuchsia-400" />
                        [ ! ] ACİL GÖREV (URGENT QUEST)
                      </span>
                      {travelMode.enabled && (
                        <span className="inline-flex items-center gap-0.5 rounded-xs border border-teal-400/60 bg-teal-500/20 px-1.5 py-0.5 font-mono-tech text-[8.5px] font-bold text-teal-200">
                          <Compass className="h-2.5 w-2.5" />
                          SEFER UYUMLU
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 font-display text-sm font-extrabold text-white">
                      {msg.urgentQuest.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-300">
                      {msg.urgentQuest.description}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-xs border px-1.5 py-0.5 font-mono-tech text-[9px] font-bold ${
                          DIFFICULTY_META[msg.urgentQuest.difficulty].badgeClass
                        }`}
                      >
                        {msg.urgentQuest.difficulty}-RANK
                      </span>
                      <span
                        className={`rounded-xs border px-1.5 py-0.5 font-mono-tech text-[9px] font-bold ${
                          STAT_META[msg.urgentQuest.stat].bgClass
                        } ${STAT_META[msg.urgentQuest.stat].borderClass} ${
                          STAT_META[msg.urgentQuest.stat].textClass
                        }`}
                      >
                        {msg.urgentQuest.stat} · {STAT_META[msg.urgentQuest.stat].label}
                      </span>
                      <span className="font-mono-tech text-[10px] font-bold text-fuchsia-300">
                        +{msg.urgentQuest.xpReward} XP
                      </span>
                    </div>

                    {msg.urgentQuest.accepted ? (
                      <div className="mt-2.5 flex items-center justify-center gap-1.5 rounded border border-emerald-400/50 bg-emerald-950/50 py-1.5 font-display text-[11px] font-bold tracking-wider text-emerald-200 uppercase">
                        <Check className="h-3.5 w-3.5" />
                        GÖREV LİSTEYE EKLENDİ
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => acceptUrgentQuest(msg.id, msg.urgentQuest!)}
                        className="mt-2.5 w-full chamfer-sm border border-fuchsia-300 bg-fuchsia-500/30 py-2 font-display text-[11px] font-black tracking-[0.16em] text-white uppercase shadow-[0_0_16px_rgba(217,70,239,0.4)] hover:bg-fuchsia-500/45 active:scale-95"
                      >
                        [ GÖREVİ KABUL ET ]
                      </button>
                    )}
                  </div>
                </div>
              )}

              <span className="mt-0.5 px-1 font-mono-tech text-[9px] text-slate-500">
                {msg.role === 'user'
                  ? profile.name
                  : msg.personality
                  ? AI_PERSONALITY_META[msg.personality].shortTag
                  : 'THE SYSTEM'}{' '}
                · {msg.timestamp}
              </span>
            </div>
          ))}

          {sending && (
            <div className="flex items-center gap-2 rounded border border-violet-400/35 bg-violet-950/35 px-3 py-2 text-xs text-violet-200">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-300" />
              Sistem verilerini analiz ediyor...
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Quick prompts */}
        <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-white/10 pt-2">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={sending}
              onClick={() => handleSend(q, q.toLowerCase().includes('acil görev'))}
              className="inline-flex items-center gap-1 rounded-xs border border-cyan-500/35 bg-cyan-950/40 px-2 py-1 text-[10px] font-medium text-cyan-200 transition hover:border-cyan-300 hover:bg-cyan-500/20 disabled:opacity-50 active:scale-95"
            >
              <Sparkles className="h-2.5 w-2.5 text-cyan-300" />
              {q}
            </button>
          ))}
        </div>

        {/* Chat Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="mt-2.5 flex gap-2"
        >
          <input
            type="text"
            value={input}
            disabled={sending}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Sisteme yaz (örn: Bana acil görev ver)..."
            className="flex-1 rounded border border-cyan-500/40 bg-slate-950/90 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-300 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Gönder"
            className="flex items-center justify-center chamfer-sm border border-cyan-400 bg-cyan-500/25 px-3.5 text-cyan-100 hover:bg-cyan-500/40 disabled:opacity-45 active:scale-95"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </SystemPanel>
    </div>
  );
};
