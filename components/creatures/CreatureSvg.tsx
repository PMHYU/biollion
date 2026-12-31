import type { CSSProperties, ReactNode } from "react";

interface Props {
  id: string;
  locked?: boolean;
  className?: string;
  glow?: boolean;
  color?: string;
}

const pulse = (dur: string, delay = "0s"): CSSProperties => ({ "--pulse-dur": dur, "--pulse-delay": delay }) as CSSProperties;

function Diatom({ c, glow }: { c: string; glow: boolean }) {
  return (
    <svg viewBox="0 0 120 120" fill="none" stroke={c} strokeWidth="1.6">
      <circle cx="60" cy="60" r="44" fill={c} fillOpacity="0.07" />
      <circle cx="60" cy="60" r="34" opacity="0.6" />
      <circle cx="60" cy="60" r="8" fill={c} fillOpacity="0.25" />
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return (
          <line
            key={i}
            x1={(60 + Math.cos(a) * 12).toFixed(1)}
            y1={(60 + Math.sin(a) * 12).toFixed(1)}
            x2={(60 + Math.cos(a) * 42).toFixed(1)}
            y2={(60 + Math.sin(a) * 42).toFixed(1)}
            opacity="0.45"
          />
        );
      })}
      <g className={glow ? "bio" : undefined} style={pulse("4s")} fill={c} stroke="none">
        {[[40, 44], [78, 50], [52, 80], [74, 76]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" />
        ))}
      </g>
    </svg>
  );
}

function Copepod({ c, glow }: { c: string; glow: boolean }) {
  return (
    <svg viewBox="0 0 160 110" fill="none" stroke={c} strokeWidth="1.6" strokeLinecap="round">
      <path d="M40 38 C 20 20, 8 14, 2 12" />
      <path d="M40 42 C 22 50, 10 66, 4 80" />
      <path d="M38 40 C 40 22, 76 20, 82 40 C 76 58, 40 58, 38 40 Z" fill={c} fillOpacity="0.1" />
      <path d="M82 40 C 88 30, 104 30, 108 40 C 104 50, 88 50, 82 40 Z" fill={c} fillOpacity="0.08" />
      <path d="M108 40 L 134 40" />
      <path d="M134 40 L 156 30 M134 40 L 156 50" />
      {[52, 60, 68, 76].map((x) => (
        <path key={x} d={`M${x} 54 L ${x - 6} 72`} opacity="0.7" />
      ))}
      <circle cx="46" cy="36" r="3" fill={c} className={glow ? "bio" : undefined} style={pulse("2.6s")} />
      <ellipse cx="120" cy="52" rx="8" ry="5" fill={c} fillOpacity="0.2" />
    </svg>
  );
}

function CombJelly({ c, glow }: { c: string; glow: boolean }) {
  const rows = [26, 38, 50, 62, 74];
  return (
    <svg viewBox="0 0 100 140" fill="none" stroke={c} strokeWidth="1.5">
      <path d="M50 8 C 82 12, 88 60, 80 96 C 74 122, 26 122, 20 96 C 12 60, 18 12, 50 8 Z" fill={c} fillOpacity="0.07" />
      {rows.map((x, i) => (
        <path
          key={x}
          d={`M${x} 22 C ${x + (x < 50 ? -6 : x > 50 ? 6 : 0)} 60, ${x + (x < 50 ? -4 : x > 50 ? 4 : 0)} 90, ${x} 112`}
          strokeDasharray="3 4"
          className={glow ? "bio" : undefined}
          style={pulse("3s", `${i * 0.25}s`)}
        />
      ))}
      <path d="M44 118 C 40 128, 46 134, 42 140 M56 118 C 60 128, 54 134, 58 140" opacity="0.5" />
    </svg>
  );
}

function Anglerfish({ c, glow }: { c: string; glow: boolean }) {
  return (
    <svg viewBox="0 0 170 120" fill="none" stroke={c} strokeWidth="1.6" strokeLinejoin="round">
      <path d="M54 34 C 46 10, 24 6, 16 14" opacity="0.7" />
      <circle cx="14" cy="16" r="5" fill="#9dfcff" stroke="none" className={glow ? "bio" : undefined} style={pulse("2.2s")} />
      <circle cx="14" cy="16" r="11" fill="#9dfcff" fillOpacity="0.15" stroke="none" />
      <path
        d="M30 64 C 30 36, 70 26, 104 40 C 124 48, 136 56, 140 62 L 166 44 L 160 66 L 166 88 L 140 72 C 132 86, 110 98, 80 98 C 48 98, 30 88, 30 64 Z"
        fill={c}
        fillOpacity="0.08"
      />
      <path d="M30 64 C 40 74, 52 80, 68 80" />
      {[36, 44, 52, 60].map((x) => (
        <path key={x} d={`M${x} ${70 + (x - 36) / 4} l 3 -8 l 3 8`} opacity="0.8" />
      ))}
      <circle cx="56" cy="50" r="3" fill={c} />
    </svg>
  );
}

function VampireSquid({ c, glow }: { c: string; glow: boolean }) {
  return (
    <svg viewBox="0 0 120 150" fill="none" stroke={c} strokeWidth="1.6" strokeLinecap="round">
      <path d="M38 30 C 20 22, 18 42, 34 44 M82 30 C 100 22, 102 42, 86 44" fill={c} fillOpacity="0.1" />
      <path d="M60 8 C 84 10, 90 40, 86 66 L 34 66 C 30 40, 36 10, 60 8 Z" fill={c} fillOpacity="0.1" />
      <path
        d="M34 66 C 20 90, 14 116, 22 140 C 34 126, 44 132, 50 144 C 56 130, 64 130, 70 144 C 76 132, 86 126, 98 140 C 106 116, 100 90, 86 66 Z"
        fill={c}
        fillOpacity="0.07"
      />
      {[34, 50, 70, 86].map((x) => (
        <path key={x} d={`M${x} 72 L ${x + (x < 60 ? -6 : 6)} 128`} opacity="0.35" strokeDasharray="2 5" />
      ))}
      <circle cx="48" cy="56" r="6" />
      <circle cx="72" cy="56" r="6" />
      <circle cx="48" cy="56" r="2" fill={c} />
      <circle cx="72" cy="56" r="2" fill={c} />
      <circle cx="34" cy="40" r="3" fill="#7de3ff" stroke="none" className={glow ? "bio" : undefined} style={pulse("3.4s")} />
      <circle cx="86" cy="40" r="3" fill="#7de3ff" stroke="none" className={glow ? "bio" : undefined} style={pulse("3.4s", "0.5s")} />
    </svg>
  );
}

function Tardigrade({ c }: { c: string; glow: boolean }) {
  return (
    <svg viewBox="0 0 170 110" fill="none" stroke={c} strokeWidth="1.6" strokeLinecap="round">
      <path
        d="M20 56 C 20 34, 40 26, 62 28 C 90 22, 120 22, 140 32 C 158 40, 160 62, 146 72 C 120 84, 60 86, 36 78 C 26 74, 20 66, 20 56 Z"
        fill={c}
        fillOpacity="0.09"
      />
      {[60, 88, 116].map((x) => (
        <path key={x} d={`M${x} 28 C ${x + 4} 50, ${x + 4} 66, ${x} 82`} opacity="0.4" />
      ))}
      <path d="M20 56 C 14 56, 10 54, 8 50" />
      <circle cx="30" cy="48" r="2.4" fill={c} />
      {[44, 76, 106, 136].map((x) => (
        <g key={x}>
          <path d={`M${x} 80 C ${x - 2} 92, ${x - 6} 98, ${x - 8} 100`} />
          <path d={`M${x - 8} 100 l -5 2 M${x - 8} 100 l -3 5 M${x - 8} 100 l 1 5`} opacity="0.8" />
        </g>
      ))}
    </svg>
  );
}

function TubeWorm({ c, glow }: { c: string; glow: boolean }) {
  return (
    <svg viewBox="0 0 120 170" fill="none" stroke={c} strokeWidth="1.6">
      {[
        [30, 70],
        [58, 50],
        [86, 76],
      ].map(([x, top]) => (
        <g key={x}>
          <path d={`M${x - 8} 168 L ${x - 6} ${top} L ${x + 6} ${top} L ${x + 8} 168`} fill={c} fillOpacity="0.07" />
          {[0.3, 0.55, 0.8].map((f) => (
            <path key={f} d={`M${x - 7} ${top + (168 - top) * f} L ${x + 7} ${top + (168 - top) * f}`} opacity="0.35" />
          ))}
          <path
            d={`M${x} ${top} C ${x - 14} ${top - 10}, ${x - 12} ${top - 26}, ${x} ${top - 30} C ${x + 12} ${top - 26}, ${x + 14} ${top - 10}, ${x} ${top} Z`}
            fill="#ff6b8b"
            fillOpacity="0.55"
            stroke="#ff6b8b"
            className={glow ? "bio" : undefined}
            style={pulse("4.5s", `${x / 40}s`)}
          />
        </g>
      ))}
      <path d="M100 166 C 104 150, 96 140, 104 124 C 110 110, 102 100, 108 88" stroke="#9dfcff" opacity="0.3" strokeDasharray="3 6" />
    </svg>
  );
}

const ART: Record<string, (p: { c: string; glow: boolean }) => ReactNode> = {
  diatom: Diatom,
  copepod: Copepod,
  "comb-jelly": CombJelly,
  anglerfish: Anglerfish,
  "vampire-squid": VampireSquid,
  tardigrade: Tardigrade,
  "tube-worm": TubeWorm,
};

const COLORS: Record<string, string> = {
  diatom: "#9dfcd6",
  copepod: "#ffb07a",
  "comb-jelly": "#c7b6ff",
  anglerfish: "#7fa9ff",
  "vampire-squid": "#ff7aa8",
  tardigrade: "#d7e1f2",
  "tube-worm": "#f4f1e8",
};

export function CreatureSvg({ id, locked, className = "", glow = true, color: override }: Props) {
  const Art = ART[id];
  if (!Art) return null;
  const color = locked ? "#4a5d80" : (override ?? COLORS[id]);
  return (
    <div
      className={className}
      style={locked ? { opacity: 0.55 } : { filter: `drop-shadow(0 0 6px ${color}66)` }}
      aria-hidden="true"
    >
      <Art c={color} glow={glow && !locked} />
    </div>
  );
}
