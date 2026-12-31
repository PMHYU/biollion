"use client";

import { motion, useTransform } from "motion/react";
import { rgbCss } from "@/lib/color";
import { MAX_DEPTH, ZONES, depthColor, depthToFraction } from "@/lib/depth";
import { useDepth } from "./ocean/DepthProvider";

const short = (m: number) => (m >= 1000 ? `${m / 1000}k` : `${m}`);

const TRACK = Array.from({ length: 15 }, (_, i) => {
  const f = i / 14;
  let lo = 0;
  let hi = MAX_DEPTH;
  for (let k = 0; k < 20; k++) {
    const mid = (lo + hi) / 2;
    if (depthToFraction(mid) < f) lo = mid;
    else hi = mid;
  }
  const [r, g, b] = depthColor(lo);
  const lift = (c: number) => Math.round(c + (255 - c) * 0.22);
  return `${rgbCss([lift(r), lift(g), lift(b)])} ${(f * 100).toFixed(1)}%`;
}).join(", ");

export function DepthGauge({ className = "" }: { className?: string }) {
  const { depth } = useDepth();
  const frac = useTransform(depth, (d) => depthToFraction(d));
  const top = useTransform(frac, (f) => `${f * 100}%`);

  return (
    <div
      className={`pointer-events-none fixed right-2 top-1/2 z-[5] h-[52vh] -translate-y-1/2 sm:right-5 sm:h-[60vh] ${className}`}
      aria-hidden="true"
    >
      <div className="relative h-full w-[5px] rounded-full" style={{ background: `linear-gradient(to bottom, ${TRACK})` }}>
        <motion.div
          className="absolute inset-x-[-1px] top-0 h-full origin-top rounded-full bg-lumen/35"
          style={{ scaleY: frac }}
        />

        {[...ZONES.map((z) => z.from), MAX_DEPTH].map((m, i) => (
          <div key={m} className="absolute right-0 flex -translate-y-1/2 items-center" style={{ top: `${depthToFraction(m) * 100}%` }}>
            <span className="mr-1.5 hidden whitespace-nowrap font-display text-[12px] uppercase tracking-[0.2em] text-foam/55 sm:inline">
              {ZONES[i]?.name ?? ""}
            </span>
            <span className="mr-1 font-display text-[12px] tabular-nums text-drift">{short(m)}</span>
            <span className="h-px w-2.5 bg-foam/40" />
          </div>
        ))}

        <motion.div className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ top }}>
          <div className="h-[3px] w-5 -translate-x-[3px] rounded-full bg-lumen shadow-[0_0_10px_2px_rgb(77_227_255/0.7)]" />
        </motion.div>
      </div>
    </div>
  );
}
