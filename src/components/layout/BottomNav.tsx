import React from 'react';
import { Bot, Map, ShieldCheck, Swords } from 'lucide-react';
import type { TabId } from '../../types/system';

interface BottomNavProps {
  activeTab: TabId;
  onChange: (tab: TabId) => void;
  hasFreeStats: boolean;
  hasActivePenalty: boolean;
}

const TABS: Array<{
  id: TabId;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'quests', label: 'Görevler', icon: Swords },
  { id: 'map', label: '66 Gün', icon: Map },
  { id: 'ai', label: 'Sistem AI', icon: Bot },
  { id: 'status', label: 'Durum', icon: ShieldCheck },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChange,
  hasFreeStats,
  hasActivePenalty,
}) => {
  return (
    <nav
      aria-label="Ana Navigasyon"
      className="sticky bottom-0 z-30 border-t border-cyan-500/30 bg-[#040a18]/92 backdrop-blur-xl pb-safe shadow-[0_-8px_30px_rgba(0,0,0,0.65)]"
    >
      <div className="mx-auto grid max-w-[430px] grid-cols-4 px-2 pt-1.5 pb-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const showRedDot = tab.id === 'quests' && hasActivePenalty;
          const showPurpleDot = tab.id === 'status' && hasFreeStats;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={`relative flex flex-col items-center justify-center rounded-md py-1.5 transition-all focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400/70 ${
                isActive ? 'text-cyan-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {/* Top glowing active bar */}
              {isActive && (
                <span className="absolute -top-1.5 h-[2px] w-10 rounded-full bg-cyan-300 shadow-[0_0_10px_#00d4ff]" />
              )}

              <div
                className={`relative flex h-8 w-11 items-center justify-center rounded-md transition-all ${
                  isActive
                    ? 'bg-cyan-500/15 shadow-[inset_0_0_12px_rgba(0,212,255,0.22)]'
                    : ''
                }`}
              >
                <Icon
                  className={`h-[19px] w-[19px] transition-transform ${
                    isActive ? 'scale-110 drop-shadow-[0_0_6px_rgba(0,212,255,0.85)]' : ''
                  }`}
                />
                {showRedDot && (
                  <span className="absolute right-1.5 top-1 h-2 w-2 rounded-full bg-red-500 shadow-[0_0_8px_#ef4444] animate-pulse" />
                )}
                {showPurpleDot && (
                  <span className="absolute right-1.5 top-1 h-2 w-2 rounded-full bg-violet-400 shadow-[0_0_8px_#8b5cf6] animate-pulse" />
                )}
              </div>

              <span
                className={`mt-0.5 font-display text-[10px] font-bold tracking-[0.08em] uppercase ${
                  isActive ? 'text-cyan-200 glow-text-cyan' : 'text-slate-400'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
