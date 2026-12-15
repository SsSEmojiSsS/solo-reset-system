import React from 'react';

type PanelVariant = 'cyan' | 'blue' | 'purple' | 'crimson' | 'amber';

interface SystemPanelProps {
  children: React.ReactNode;
  variant?: PanelVariant;
  className?: string;
  innerClassName?: string;
  showCorners?: boolean;
  onClick?: () => void;
}

const VARIANT_STYLES: Record<
  PanelVariant,
  {
    outerBg: string;
    innerBg: string;
    corner: string;
    shadow: string;
  }
> = {
  cyan: {
    outerBg: 'bg-gradient-to-br from-cyan-400/75 via-blue-500/45 to-cyan-500/70',
    innerBg: 'bg-[#060f22]/90',
    corner: 'border-cyan-300',
    shadow: 'drop-shadow-[0_0_12px_rgba(0,212,255,0.2)]',
  },
  blue: {
    outerBg: 'bg-gradient-to-br from-blue-400/75 via-cyan-500/40 to-indigo-500/70',
    innerBg: 'bg-[#060e21]/90',
    corner: 'border-blue-300',
    shadow: 'drop-shadow-[0_0_12px_rgba(59,130,246,0.22)]',
  },
  purple: {
    outerBg: 'bg-gradient-to-br from-violet-400/85 via-purple-600/50 to-fuchsia-500/75',
    innerBg: 'bg-[#0c071e]/92',
    corner: 'border-violet-300',
    shadow: 'drop-shadow-[0_0_16px_rgba(139,92,246,0.3)]',
  },
  crimson: {
    outerBg: 'bg-gradient-to-br from-red-500/90 via-rose-600/55 to-red-500/80',
    innerBg: 'bg-[#17060b]/92',
    corner: 'border-red-400',
    shadow: 'drop-shadow-[0_0_16px_rgba(239,68,68,0.32)]',
  },
  amber: {
    outerBg: 'bg-gradient-to-br from-amber-400/80 via-orange-500/45 to-amber-500/70',
    innerBg: 'bg-[#140e05]/90',
    corner: 'border-amber-300',
    shadow: 'drop-shadow-[0_0_12px_rgba(245,158,11,0.22)]',
  },
};

export const SystemPanel: React.FC<SystemPanelProps> = ({
  children,
  variant = 'cyan',
  className = '',
  innerClassName = 'p-4',
  showCorners = true,
  onClick,
}) => {
  const style = VARIANT_STYLES[variant];

  return (
    <div
      onClick={onClick}
      className={`relative ${style.shadow} ${onClick ? 'cursor-pointer active:scale-[0.99] transition-transform' : ''} ${className}`}
    >
      {/* Chamfered glowing frame */}
      <div className={`chamfer-md p-[1px] ${style.outerBg}`}>
        <div
          className={`chamfer-md relative overflow-hidden backdrop-blur-md ${style.innerBg} ${innerClassName}`}
        >
          {/* Subtle top specular line */}
          <div className="pointer-events-none absolute inset-x-4 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent" />
          {children}
        </div>
      </div>

      {/* Holographic corner accent brackets */}
      {showCorners && (
        <>
          <span
            className={`pointer-events-none absolute right-0 top-0 h-2.5 w-2.5 border-r-2 border-t-2 ${style.corner} opacity-80`}
          />
          <span
            className={`pointer-events-none absolute bottom-0 left-0 h-2.5 w-2.5 border-b-2 border-l-2 ${style.corner} opacity-80`}
          />
        </>
      )}
    </div>
  );
};
