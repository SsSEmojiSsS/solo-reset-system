import React, { useState } from 'react';
import { Calendar, Compass, Plane, ShieldCheck, Sparkles, X } from 'lucide-react';
import { EXPEDITION_QUEST_PRESETS } from '../../data/presets';
import { getLocalDateString } from '../../utils/gameLogic';
import { SystemPanel } from './SystemPanel';

interface TravelModeModalProps {
  open: boolean;
  pausedQuestCount: number;
  onClose: () => void;
  onConfirm: (payload: { returnDate: string | null; addExpeditionQuests: boolean }) => void;
}

export const TravelModeModal: React.FC<TravelModeModalProps> = ({
  open,
  pausedQuestCount,
  onClose,
  onConfirm,
}) => {
  const [returnDate, setReturnDate] = useState<string>('');
  const [addExpeditionQuests, setAddExpeditionQuests] = useState<boolean>(true);

  if (!open) return null;

  const minDate = getLocalDateString();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-[375px] animate-system-boot">
        <SystemPanel variant="cyan" innerClassName="p-4 scanlines">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-teal-300" />
              <span className="font-display text-xs font-black tracking-[0.18em] text-teal-300 glow-text-cyan uppercase">
                [ ! ] SEYAHAT PROTOKOLÜ
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Kapat"
              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="my-3 h-[1px] bg-gradient-to-r from-transparent via-teal-400/70 to-transparent" />

          {/* Protection Summary */}
          <div className="rounded border border-teal-400/40 bg-teal-950/35 p-3">
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />
              <div className="text-[11px] leading-relaxed text-teal-100/95">
                <strong>Seri Koruması &amp; Ceza Kalkanı</strong> devreye girer. Seyahat boyunca
                Ceza Bölgesi tetiklenmez, mevcut serin korunur
                {pausedQuestCount > 0
                  ? ` ve ${pausedQuestCount} ev/salon görevin otomatik duraklatılır.`
                  : '.'}
              </div>
            </div>
          </div>

          {/* Optional Return Date */}
          <div className="mt-3.5">
            <label className="flex items-center justify-between font-display text-[11px] font-bold tracking-wider text-slate-300 uppercase">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-cyan-300" />
                Dönüş Tarihi (Opsiyonel)
              </span>
              {returnDate && (
                <button
                  type="button"
                  onClick={() => setReturnDate('')}
                  className="font-mono-tech text-[10px] font-normal text-cyan-300 hover:underline"
                >
                  Temizle
                </button>
              )}
            </label>
            <input
              type="date"
              min={minDate}
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
              className="mt-1.5 w-full rounded border border-cyan-500/40 bg-slate-950/90 px-3 py-2 font-mono-tech text-xs text-white outline-none focus:border-teal-300"
            />
            <p className="mt-1 text-[10px] text-slate-400">
              Boş bırakırsan sen kapatana kadar Sefer Modu açık kalır.
            </p>
          </div>

          {/* Expedition Quests Prompt */}
          <div className="mt-3.5 rounded border border-cyan-500/35 bg-slate-950/80 p-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-display text-xs font-extrabold tracking-wide text-white">
                  Seyahat süresince geçerli hafif sefer görevleri eklensin mi?
                </p>
                <p className="mt-0.5 text-[10px] text-slate-400">
                  Sefer Modu kapatıldığında bu görevler otomatik temizlenir.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={addExpeditionQuests}
                onClick={() => setAddExpeditionQuests((v) => !v)}
                className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                  addExpeditionQuests
                    ? 'border-teal-300 bg-teal-500/40'
                    : 'border-slate-600 bg-slate-800'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 rounded-full transition-transform ${
                    addExpeditionQuests
                      ? 'translate-x-4 bg-teal-200 shadow-[0_0_8px_#2dd4bf]'
                      : 'translate-x-0.5 bg-slate-400'
                  }`}
                />
              </button>
            </div>

            {addExpeditionQuests && (
              <div className="mt-2.5 space-y-1.5 border-t border-white/10 pt-2">
                {EXPEDITION_QUEST_PRESETS.map((q) => (
                  <div
                    key={q.title}
                    className="flex items-center justify-between text-[11px] text-teal-100/90"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Sparkles className="h-3 w-3 shrink-0 text-teal-300" />
                      <span className="truncate">{q.title}</span>
                    </span>
                    <span className="ml-2 shrink-0 font-mono-tech text-[10px] font-bold text-cyan-300">
                      +{q.xpReward} XP
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-slate-700 bg-slate-900 px-3.5 py-2.5 font-display text-xs font-bold text-slate-300 uppercase active:scale-95"
            >
              Vazgeç
            </button>
            <button
              type="button"
              onClick={() =>
                onConfirm({
                  returnDate: returnDate || null,
                  addExpeditionQuests,
                })
              }
              className="flex flex-1 items-center justify-center gap-1.5 chamfer-sm border border-teal-300 bg-teal-500/25 py-2.5 font-display text-xs font-extrabold tracking-[0.14em] text-teal-100 uppercase shadow-[0_0_18px_rgba(45,212,191,0.35)] hover:bg-teal-500/35 active:scale-95"
            >
              <Plane className="h-3.5 w-3.5" />
              Sefer Modunu Başlat
            </button>
          </div>
        </SystemPanel>
      </div>
    </div>
  );
};
