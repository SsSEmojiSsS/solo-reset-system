import React from 'react';
import { STAT_META } from '../../data/presets';
import type { PlayerStats, StatKey } from '../../types/system';

interface StatRadarChartProps {
  stats: PlayerStats;
  isMonarch?: boolean;
}

const AXES: StatKey[] = ['STR', 'AGI', 'VIT', 'INT', 'PER'];

export const StatRadarChart: React.FC<StatRadarChartProps> = ({
  stats,
  isMonarch = false,
}) => {
  const size = 250;
  const cx = size / 2;
  const cy = size / 2 + 4;
  const radius = 82;

  const maxStatValue = Math.max(25, ...AXES.map((k) => stats[k])) + 5;

  const getPoint = (index: number, valueRatio: number) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / AXES.length;
    return {
      x: cx + Math.cos(angle) * radius * valueRatio,
      y: cy + Math.sin(angle) * radius * valueRatio,
    };
  };

  const rings = [0.25, 0.5, 0.75, 1];
  const strokeAccent = isMonarch ? '#a855f7' : '#00d4ff';
  const fillAccent = isMonarch ? 'rgba(139, 92, 246, 0.32)' : 'rgba(0, 212, 255, 0.25)';

  const dataPoints = AXES.map((key, idx) => {
    const ratio = Math.min(1, Math.max(0.12, stats[key] / maxStatValue));
    return getPoint(idx, ratio);
  });

  const dataPolygon = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="relative flex items-center justify-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="h-[235px] w-[235px] overflow-visible"
        aria-label="Oyuncu Stat Radar Grafiği"
      >
        <defs>
          <filter id="radarGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Concentric pentagons */}
        {rings.map((ring) => {
          const pts = AXES.map((_, idx) => {
            const p = getPoint(idx, ring);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          }).join(' ');
          return (
            <polygon
              key={ring}
              points={pts}
              fill="none"
              stroke={ring === 1 ? 'rgba(0,212,255,0.34)' : 'rgba(148,163,184,0.18)'}
              strokeWidth={ring === 1 ? 1.2 : 0.8}
              strokeDasharray={ring === 1 ? undefined : '2 3'}
            />
          );
        })}

        {/* Axis lines */}
        {AXES.map((key, idx) => {
          const outer = getPoint(idx, 1);
          return (
            <line
              key={key}
              x1={cx}
              y1={cy}
              x2={outer.x}
              y2={outer.y}
              stroke="rgba(0,212,255,0.22)"
              strokeWidth="0.9"
            />
          );
        })}

        {/* Stat filled polygon */}
        <polygon
          points={dataPolygon}
          fill={fillAccent}
          stroke={strokeAccent}
          strokeWidth="2.2"
          filter="url(#radarGlow)"
          className="transition-all duration-300"
        />

        {/* Vertex dots */}
        {dataPoints.map((pt, idx) => (
          <circle
            key={AXES[idx]}
            cx={pt.x}
            cy={pt.y}
            r="3.8"
            fill="#ffffff"
            stroke={strokeAccent}
            strokeWidth="2"
            filter="url(#radarGlow)"
          />
        ))}

        {/* Axis labels */}
        {AXES.map((key, idx) => {
          const labelPt = getPoint(idx, 1.24);
          const meta = STAT_META[key];
          return (
            <g key={key}>
              <text
                x={labelPt.x}
                y={labelPt.y - 3}
                textAnchor="middle"
                className="fill-cyan-200 font-display text-[11px] font-extrabold tracking-wider"
              >
                {meta.code}
              </text>
              <text
                x={labelPt.x}
                y={labelPt.y + 10}
                textAnchor="middle"
                className="fill-slate-400 font-mono-tech text-[9.5px] font-semibold"
              >
                {meta.label} · {stats[key]}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
