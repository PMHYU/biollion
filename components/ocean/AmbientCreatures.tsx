import type { CSSProperties, ReactNode } from "react";

export interface AmbientCreature {
  id: string;
  depth: number;
  offsetY?: number;
  width: number;
  driftDur: number;
  driftDelay: number;
  reverse?: boolean;
  label: string;
  render: () => ReactNode;
}

const fish = (x: number, y: number, s: number, key: number) => (
  <path
    key={key}
    transform={`translate(${x} ${y}) scale(${s})`}
    d="M0 0 Q8 -5.5 17 0 Q8 5.5 0 0 Z M16 0 L22 -4 L21 0 L22 4 Z"
  />
);

const FishSchool = () => (
  <svg viewBox="0 0 160 70" fill="rgb(4 26 46 / 0.55)">
    {[
      [10, 20, 1],
      [38, 10, 0.9],
      [44, 34, 1.1],
      [70, 22, 1],
      [92, 8, 0.8],
      [100, 40, 0.95],
      [124, 24, 1.05],
      [24, 50, 0.85],
      [66, 52, 0.9],
      [136, 50, 0.8],
    ].map(([x, y, s], i) => fish(x, y, s, i))}
  </svg>
);

const SpermWhale = () => (
  <svg viewBox="0 0 280 80" fill="rgb(2 12 30 / 0.55)">
    <path d="M8 40 C8 18 30 12 74 12 L176 17 C206 19 228 27 244 35 L268 20 C270 30 266 38 262 40 C266 42 270 50 268 60 L244 45 C222 54 192 62 150 62 L64 64 C30 64 8 58 8 40 Z" />
    <path d="M90 60 Q100 74 116 70 Q106 64 104 58 Z" />
  </svg>
);

const Jellyfish = ({ glow }: { glow: boolean }) => {
  const c = glow ? "rgb(214 160 255)" : "rgb(176 214 255)";
  return (
    <svg viewBox="0 0 60 110" fill="none" stroke={c} strokeWidth="1.4" strokeLinecap="round">
      <g className={glow ? "bio" : undefined} style={{ "--pulse-dur": "4.2s" } as CSSProperties}>
        <path d="M6 30 C6 12 18 4 30 4 C42 4 54 12 54 30 C47 27 40 32 30 29 C20 32 13 27 6 30 Z" fill={c} fillOpacity="0.12" />
        <path d="M16 24 C18 16 24 11 30 10" opacity="0.6" />
      </g>
      <g className="tentacles" opacity="0.7">
        <path d="M14 31 Q10 52 16 70 Q20 86 14 104" />
        <path d="M24 32 Q28 54 22 74 Q18 88 24 100" />
        <path d="M36 32 Q32 54 38 74 Q42 88 36 102" />
        <path d="M46 31 Q50 50 44 68 Q40 84 46 96" />
      </g>
    </svg>
  );
};

const Lanternfish = () => (
  <svg viewBox="0 0 90 40" fill="none">
    <path
      d="M4 20 C16 8 40 6 60 12 C68 14 74 17 78 20 L88 11 L86 20 L88 29 L78 20 C74 23 68 26 60 28 C40 34 16 32 4 20 Z"
      fill="rgb(20 36 66 / 0.9)"
      stroke="rgb(120 160 220 / 0.5)"
      strokeWidth="1"
    />
    <circle cx="14" cy="18" r="3" fill="rgb(160 190 230 / 0.6)" />
    <g className="bio" fill="rgb(77 227 255)" style={{ "--pulse-dur": "2.8s" } as CSSProperties}>
      {[20, 28, 36, 44, 52, 60].map((x, i) => (
        <circle key={x} cx={x} cy={25 + (i % 2)} r="1.6" />
      ))}
    </g>
  </svg>
);

const Siphonophore = () => (
  <svg viewBox="0 0 240 60" fill="none">
    <path d="M4 30 C40 6 80 54 120 30 C160 6 200 54 236 30" stroke="rgb(110 170 255 / 0.35)" strokeWidth="1" />
    {Array.from({ length: 13 }, (_, i) => {
      const x = 8 + i * 18;
      const y = (30 + Math.sin((x / 236) * Math.PI * 2) * -18).toFixed(1);
      return (
        <ellipse
          key={i}
          className="bio"
          style={{ "--pulse-dur": "3.6s", "--pulse-delay": `${(i * 0.18).toFixed(2)}s` } as CSSProperties}
          cx={x}
          cy={y}
          rx="4.5"
          ry="3"
          fill="rgb(110 190 255 / 0.85)"
        />
      );
    })}
  </svg>
);

const GulperEel = () => (
  <svg viewBox="0 0 220 70" fill="none" strokeLinecap="round">
    <path
      d="M10 26 Q30 6 52 22 L44 34 Q30 44 10 36 Z"
      fill="rgb(12 16 32 / 0.95)"
      stroke="rgb(150 140 200 / 0.45)"
      strokeWidth="1.2"
    />
    <path d="M48 28 C90 24 110 50 150 44 C180 40 196 26 212 30" stroke="rgb(150 140 200 / 0.45)" strokeWidth="2" />
    <circle className="bio" cx="212" cy="30" r="3.2" fill="rgb(255 107 139)" style={{ "--pulse-dur": "2.4s" } as CSSProperties} />
  </svg>
);

const DumboOctopus = () => (
  <svg viewBox="0 0 80 80" fill="none" stroke="rgb(255 190 210 / 0.55)" strokeWidth="1.3">
    <path d="M22 34 C20 16 30 8 40 8 C50 8 60 16 58 34" fill="rgb(255 190 210 / 0.08)" />
    <path d="M22 22 C12 14 8 22 14 28 Z M58 22 C68 14 72 22 66 28 Z" fill="rgb(255 190 210 / 0.12)" />
    <path d="M22 34 C14 46 10 56 16 64 C24 56 28 52 32 60 C36 52 44 52 48 60 C52 52 56 56 64 64 C70 56 66 46 58 34 Z" fill="rgb(255 190 210 / 0.07)" />
    <circle cx="33" cy="24" r="1.6" fill="rgb(255 190 210 / 0.8)" />
    <circle cx="47" cy="24" r="1.6" fill="rgb(255 190 210 / 0.8)" />
  </svg>
);

const Snailfish = () => (
  <svg viewBox="0 0 110 44" fill="none">
    <path
      d="M6 22 C6 10 18 6 30 8 C52 12 70 18 104 20 C70 24 52 32 30 36 C18 38 6 34 6 22 Z"
      fill="rgb(225 232 255 / 0.13)"
      stroke="rgb(225 232 255 / 0.45)"
      strokeWidth="1.1"
    />
    <path d="M40 10 C60 4 80 12 100 18 M40 34 C60 40 80 30 100 22" stroke="rgb(225 232 255 / 0.25)" strokeWidth="0.8" />
    <circle cx="16" cy="18" r="1.4" fill="rgb(225 232 255 / 0.7)" />
  </svg>
);

export const AMBIENT_CREATURES: AmbientCreature[] = [
  { id: "school-a", depth: 45, width: 150, driftDur: 70, driftDelay: -20, label: "fish school", render: FishSchool },
  { id: "school-b", depth: 140, offsetY: 30, width: 110, driftDur: 85, driftDelay: -60, reverse: true, label: "fish school", render: FishSchool },
  { id: "whale", depth: 330, width: 260, driftDur: 140, driftDelay: -30, label: "sperm whale", render: SpermWhale },
  { id: "jelly-a", depth: 620, width: 52, driftDur: 160, driftDelay: -90, reverse: true, label: "jellyfish", render: () => <Jellyfish glow={false} /> },
  { id: "jelly-b", depth: 1350, width: 60, driftDur: 180, driftDelay: -40, label: "glowing jellyfish", render: () => <Jellyfish glow /> },
  { id: "lantern-a", depth: 1900, width: 78, driftDur: 75, driftDelay: -10, reverse: true, label: "lanternfish", render: Lanternfish },
  { id: "lantern-b", depth: 2050, offsetY: 40, width: 62, driftDur: 82, driftDelay: -50, reverse: true, label: "lanternfish", render: Lanternfish },
  { id: "siphon", depth: 2900, width: 230, driftDur: 200, driftDelay: -120, label: "siphonophore", render: Siphonophore },
  { id: "gulper", depth: 4600, width: 200, driftDur: 150, driftDelay: -70, reverse: true, label: "gulper eel", render: GulperEel },
  { id: "dumbo", depth: 5300, width: 70, driftDur: 190, driftDelay: -30, label: "dumbo octopus", render: DumboOctopus },
  { id: "snail", depth: 6650, width: 100, driftDur: 230, driftDelay: -100, reverse: true, label: "hadal snailfish", render: Snailfish },
];

export const DEPTH_LABELS: { depth: number; text: string; zone?: boolean; side?: "left" | "right" }[] = [
  { depth: 0, text: "Sunlit zone · 0 m", zone: true },
  { depth: 60, text: "phytoplankton fix most of the ocean's carbon up here", side: "right" },
  { depth: 200, text: "Twilight zone · 200 m", zone: true },
  { depth: 480, text: "zooplankton migrate up here every night to feed", side: "left" },
  { depth: 1000, text: "Midnight zone · 1,000 m", zone: true },
  { depth: 1600, text: "no sunlight: most animals here make their own light", side: "right" },
  { depth: 2500, text: "vent bacteria fix carbon by chemosynthesis, not light", side: "left" },
  { depth: 3300, text: "marine snow: falling detritus feeds the deep", side: "right" },
  { depth: 4000, text: "Abyssal zone · 4,000 m", zone: true },
  { depth: 5000, text: "around 500 times surface pressure", side: "left" },
  { depth: 6000, text: "Hadal zone · 6,000 m", zone: true },
  { depth: 6500, text: "trenches form where one tectonic plate sinks under another", side: "right" },
  { depth: 7000, text: "7,000 m · maximum dive", zone: true },
];
