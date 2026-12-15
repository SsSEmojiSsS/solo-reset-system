import React from 'react';

interface HolographicBarProps {
  label: string;
  current: number;
  max: number;
  unit?: string;
  color: 'cyan' | 'purple' | 'emerald' | 'blue' | 'red';
  compact?: boolean;
}

const BAR_COLORS = {
  cyan: {
    fill: 'from-blue-500 via-cyan-400 to-sky-300',
    glow: 'shadow-[0_0_12px_rgba(0,212,255,0.65)]',
    text: 'text-cyan-300',
  },
  purple: {
    fill: 'from-indigo-600 via-violet-500 to-fuchsia-400',
    glow: 'shadow-[0_0_12px_rgba(139,92,246,0.7)]',
    text: 'text-violet-300',
  },
  emerald: {
    fill: 'from-emerald-600 via-emerald-400 to-teal-300',
    glow: 'shadow-[0_0_12px_rgba(16,185,129,0.65)]',
    text: 'text-emerald-300',
  },
  blue: {
    fill: 'from-blue-700 via-blue-500 to-cyan-300',
    glow: 'shadow-[0_0_12px_rgba(59,130,246,0.65)]',
    text: 'text-blue-300',
  },
  red: {
    fill: 'from-red-700 via-red-500 to-rose-400',
    glow: 'shadow-[0_0_12px_rgba(239,68,68,0.65)]',
    text: 'text-red-300',
  },
};

export const HolographicBar: React.FC<HolographicBarProps> = ({
  label,
  current,
  max,
  unit = '',
  color,
  compact = false,
}) => {
  const pct = max > 0 ? Math.max(0, Math.min(100, (current / max) * 100)) : 0;
  const style = BAR_COLORS[color];

  return (
    <div className="w-full">
      <div className="mb-1 flex items-center justify-between text-[11px]">
        <span className={`font-display font-bold tracking-[0.14em] uppercase ${style.text}`}>
          {label}
        </span>
        <span className="font-mono-tech text-[11px] font-semibold text-slate-200">
          {current}
          <span className="text-slate-500"> / {max}</span>
          {unit ? <span className="ml-0.5 text-[10px] text-slate-400">{unit}</span> : null}
        </span>
      </div>
      <div
        className={`relative w-full overflow-hidden rounded-xs border border-white/10 bg-slate-950/90 ${
          compact ? 'h-2' : 'h-2.5'
        }`}
      >
        <div
          className={`h-full bg-gradient-to-r ${style.fill} ${style.glow} animate-shimmer transition-all duration-500 ease-out`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};
