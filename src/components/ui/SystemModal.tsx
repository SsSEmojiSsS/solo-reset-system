import React from 'react';
import { AlertTriangle, CheckCircle2, Info, Sparkles } from 'lucide-react';
import type { SystemNotification } from '../../types/system';
import { SystemPanel } from './SystemPanel';

interface SystemModalProps {
  notification: SystemNotification | null;
  onDismiss: () => void;
}

export const SystemModal: React.FC<SystemModalProps> = ({ notification, onDismiss }) => {
  if (!notification) return null;

  const variantMap = {
    info: {
      panel: 'cyan' as const,
      headerText: 'text-cyan-300 glow-text-cyan',
      icon: <Info className="h-5 w-5 text-cyan-300" />,
      btnClass:
        'bg-cyan-500/20 border-cyan-400 text-cyan-100 hover:bg-cyan-500/35 shadow-[0_0_16px_rgba(0,212,255,0.35)]',
      divider: 'via-cyan-400/60',
      bullet: 'bg-cyan-400',
    },
    success: {
      panel: 'cyan' as const,
      headerText: 'text-cyan-300 glow-text-cyan',
      icon: <CheckCircle2 className="h-5 w-5 text-cyan-300" />,
      btnClass:
        'bg-cyan-500/25 border-cyan-400 text-cyan-100 hover:bg-cyan-500/40 shadow-[0_0_18px_rgba(0,212,255,0.4)]',
      divider: 'via-cyan-400/70',
      bullet: 'bg-cyan-400',
    },
    levelup: {
      panel: 'purple' as const,
      headerText: 'text-violet-300 glow-text-purple',
      icon: <Sparkles className="h-5 w-5 text-violet-300" />,
      btnClass:
        'bg-violet-600/30 border-violet-400 text-violet-100 hover:bg-violet-600/45 shadow-[0_0_20px_rgba(139,92,246,0.5)]',
      divider: 'via-violet-400/80',
      bullet: 'bg-violet-400',
    },
    penalty: {
      panel: 'crimson' as const,
      headerText: 'text-red-400 glow-text-red',
      icon: <AlertTriangle className="h-5 w-5 text-red-400" />,
      btnClass:
        'bg-red-600/30 border-red-400 text-red-100 hover:bg-red-600/45 shadow-[0_0_20px_rgba(239,68,68,0.5)]',
      divider: 'via-red-500/80',
      bullet: 'bg-red-400',
    },
  };

  const cfg = variantMap[notification.variant];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-[360px] animate-system-boot">
        <SystemPanel variant={cfg.panel} innerClassName="p-5 scanlines">
          {/* Header */}
          <div className="flex items-center justify-center gap-2">
            {cfg.icon}
            <span
              className={`font-display text-sm font-extrabold tracking-[0.18em] uppercase ${cfg.headerText}`}
            >
              {notification.header || '[ ! ] SİSTEM BİLDİRİMİ'}
            </span>
          </div>

          <div
            className={`my-3 h-[1px] w-full bg-gradient-to-r from-transparent ${cfg.divider} to-transparent`}
          />

          {/* Body */}
          <div className="text-center">
            <h3 className="font-display text-lg font-extrabold tracking-wide text-white">
              {notification.title}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              {notification.message}
            </p>
          </div>

          {/* Detail bullets */}
          {notification.details && notification.details.length > 0 && (
            <div className="mt-4 space-y-1.5 rounded bg-black/35 p-3 border border-white/10">
              {notification.details.map((line, i) => (
                <div key={i} className="flex items-start gap-2 text-left text-xs text-slate-200">
                  <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${cfg.bullet}`} />
                  <span>{line}</span>
                </div>
              ))}
            </div>
          )}

          {/* Action CTA */}
          <button
            type="button"
            onClick={onDismiss}
            className={`mt-5 w-full chamfer-sm border py-2.5 font-display text-xs font-extrabold tracking-[0.2em] uppercase transition-all active:scale-95 ${cfg.btnClass}`}
          >
            [ {notification.ctaLabel || 'KABUL ET'} ]
          </button>
        </SystemPanel>
      </div>
    </div>
  );
};
