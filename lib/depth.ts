import { hexToRgb, mixOklch, oklchToRgb, rgbToOklch, type OKLCH, type RGB } from "./color";

export const MAX_DEPTH = 7000;
export const METRES_PER_POINT = 10;

export type ZoneId = "sunlit" | "twilight" | "midnight" | "abyssal" | "hadal";

export interface Zone {
  id: ZoneId;
  name: string;
  latin: string;
  from: number;
  to: number;
}

export const ZONES: readonly Zone[] = [
  { id: "sunlit", name: "Sunlit", latin: "Epipelagic", from: 0, to: 200 },
  { id: "twilight", name: "Twilight", latin: "Mesopelagic", from: 200, to: 1000 },
  { id: "midnight", name: "Midnight", latin: "Bathypelagic", from: 1000, to: 4000 },
  { id: "abyssal", name: "Abyssal", latin: "Abyssopelagic", from: 4000, to: 6000 },
  { id: "hadal", name: "Hadal", latin: "Hadopelagic", from: 6000, to: MAX_DEPTH },
];

export function zoneAt(depth: number): Zone {
  for (const z of ZONES) if (depth < z.to) return z;
  return ZONES[ZONES.length - 1];
}

const SEGMENTS = [
  { from: 0, to: 200, screens: 2 },
  { from: 200, to: 1000, screens: 2.5 },
  { from: 1000, to: 4000, screens: 4 },
  { from: 4000, to: 6000, screens: 2.5 },
  { from: 6000, to: MAX_DEPTH, screens: 2 },
] as const;

export const TOTAL_SCREENS = SEGMENTS.reduce((s, x) => s + x.screens, 0);

export const CAMERA_ANCHOR = 0.38;

export function depthToScreens(depth: number): number {
  if (depth <= 0) return (depth / SEGMENTS[0].to) * SEGMENTS[0].screens;
  let acc = 0;
  for (const s of SEGMENTS) {
    if (depth <= s.to) return acc + ((depth - s.from) / (s.to - s.from)) * s.screens;
    acc += s.screens;
  }
  const last = SEGMENTS[SEGMENTS.length - 1];
  return acc + ((depth - last.to) / (last.to - last.from)) * last.screens;
}

export function screensToDepth(screens: number): number {
  if (screens <= 0) return (screens / SEGMENTS[0].screens) * SEGMENTS[0].to;
  let acc = 0;
  for (const s of SEGMENTS) {
    if (screens <= acc + s.screens) return s.from + ((screens - acc) / s.screens) * (s.to - s.from);
    acc += s.screens;
  }
  const last = SEGMENTS[SEGMENTS.length - 1];
  return last.to + ((screens - acc) / last.screens) * (last.to - last.from);
}

export const depthToFraction = (depth: number) =>
  Math.min(1, Math.max(0, depthToScreens(depth) / TOTAL_SCREENS));

export const COLOR_STOPS: readonly { depth: number; hex: string }[] = [
  { depth: 0, hex: "#1b9fb3" },
  { depth: 70, hex: "#1578ad" },
  { depth: 200, hex: "#0c4a8a" },
  { depth: 550, hex: "#0a2f66" },
  { depth: 1000, hex: "#081b3c" },
  { depth: 2400, hex: "#050a14" },
  { depth: 4000, hex: "#03070f" },
  { depth: 5600, hex: "#020409" },
  { depth: 6400, hex: "#030818" },
  { depth: MAX_DEPTH, hex: "#050d26" },
];

export const SKY_TOP = "#0b1b30";
export const SKY_HORIZON = "#3d8ea6";

const STOPS_OKLCH: { depth: number; c: OKLCH }[] = COLOR_STOPS.map((s) => ({
  depth: s.depth,
  c: rgbToOklch(hexToRgb(s.hex)),
}));

function computeDepthColor(depth: number): RGB {
  const d = Math.min(MAX_DEPTH, Math.max(0, depth));
  for (let i = 1; i < STOPS_OKLCH.length; i++) {
    const a = STOPS_OKLCH[i - 1];
    const b = STOPS_OKLCH[i];
    if (d <= b.depth) {
      const t = (d - a.depth) / (b.depth - a.depth);
      return oklchToRgb(mixOklch(a.c, b.c, t * t * (3 - 2 * t)));
    }
  }
  return oklchToRgb(STOPS_OKLCH[STOPS_OKLCH.length - 1].c);
}

const LUT_STEP = 5;
const LUT: RGB[] = Array.from({ length: MAX_DEPTH / LUT_STEP + 1 }, (_, i) =>
  computeDepthColor(i * LUT_STEP),
);

export function depthColor(depth: number): RGB {
  const i = Math.round(Math.min(MAX_DEPTH, Math.max(0, depth)) / LUT_STEP);
  return LUT[i];
}

export interface DescentTuning {
  minDuration: number;
  maxDuration: number;
  ease: EasePreset;
}

export type EasePreset = "io" | "out" | "spring" | "linear";

export const EASES = {
  io: [0.65, 0, 0.35, 1],
  out: [0.22, 1, 0.36, 1],
  snap: [0.34, 1.56, 0.64, 1],
} as const;

export const DEFAULT_TUNING: DescentTuning = { minDuration: 1.2, maxDuration: 2.0, ease: "io" };

export function descentDuration(deltaMetres: number, t: DescentTuning = DEFAULT_TUNING): number {
  const k = Math.min(1, Math.abs(deltaMetres) / 1000);
  return t.minDuration + (t.maxDuration - t.minDuration) * Math.sqrt(k);
}

export const formatDepth = (m: number) => `${Math.round(m).toLocaleString("en-US")} m`;

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
