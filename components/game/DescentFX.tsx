"use client";

import { AnimatePresence, motion } from "motion/react";
import { useMemo } from "react";
import { RAREST_CALLOUT } from "@/lib/brand";
import { TIER_BY_ID, type TierId } from "@/lib/tiers";

export interface FxCue {
  tier: TierId;
  key: number;
}

interface Look {
  clear: number;
  dark: number;
  hold: number;
  ring: number;
  wash: number;
}

const LOOKS: Record<TierId, Look> = {
  plankton: { clear: 0, dark: 0, hold: 0, ring: 0, wash: 0.06 },
  goldfish: { clear: 0, dark: 0, hold: 0, ring: 0, wash: 0.1 },
  schooler: { clear: 46, dark: 0.35, hold: 0.6, ring: 0.25, wash: 0.12 },
  rare: { clear: 36, dark: 0.6, hold: 0.9, ring: 0.45, wash: 0.16 },
  deepcut: { clear: 26, dark: 0.86, hold: 1.5, ring: 0.7, wash: 0.1 },
  mrharts: { clear: 11, dark: 0.97, hold: 2.6, ring: 1, wash: 0.08 },
};

export const SHAKE: Record<TierId, number> = {
  plankton: 0,
  goldfish: 0,
  schooler: 0,
  rare: 0.5,
  deepcut: 0.8,
  mrharts: 1.2,
};

export function shakeKeyframes(strength: number) {
  const s = strength;
  return {
    x: [0, -10 * s, 9 * s, -7 * s, 6 * s, -3 * s, 0],
    y: [0, 5 * s, -6 * s, 4 * s, -3 * s, 2 * s, 0],
    rotate: [0, -0.6 * s, 0.5 * s, -0.35 * s, 0.25 * s, -0.1 * s, 0],
    transition: { duration: 0.55 + 0.25 * s, ease: "easeOut" as const },
  };
}

export function DescentFX({ cue, reducedMotion }: { cue: FxCue | null; reducedMotion?: boolean }) {
  const sparks = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => {
        const a = (i / 26) * Math.PI * 2 + Math.random() * 0.3;
        const d = 120 + Math.random() * 220;
        return { x: Math.cos(a) * d, y: Math.sin(a) * d, s: 3 + Math.random() * 5, delay: 0.5 + Math.random() * 0.5 };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cue?.key],
  );

  if (!cue) return null;
  const look = LOOKS[cue.tier];
  const hex = TIER_BY_ID[cue.tier].hex;
  const total = 0.45 + look.hold + 0.9;
  const holdEnd = (0.45 + look.hold) / total;

  if (reducedMotion) {
    return (
      <AnimatePresence>
        <motion.div
          key={cue.key}
          className="pointer-events-none fixed inset-0 z-[40]"
          style={{ background: hex }}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.12, 0] }}
          transition={{ duration: 0.8 }}
        />
      </AnimatePresence>
    );
  }

  const mrHarts = cue.tier === "mrharts";
  return (
    <AnimatePresence>
      <div key={cue.key} className="pointer-events-none fixed inset-0 z-[40]" aria-hidden="true">
        {look.wash > 0 && (
          <motion.div
            className="absolute inset-0"
            style={{ background: hex }}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, look.wash, 0] }}
            transition={{ duration: 1.1, ease: "easeOut" }}
          />
        )}

        {look.dark > 0 && (
          <motion.div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(circle at 50% ${mrHarts ? 50 : 48}%, transparent ${look.clear}vmax, ${hex}${Math.round(
                look.ring * 70,
              )
                .toString(16)
                .padStart(2, "0")} ${look.clear + 2}vmax, rgb(2 4 10 / ${look.dark}) ${look.clear + 9}vmax)`,
            }}
            initial={{ opacity: 0, scale: 1.6 }}
            animate={{ opacity: [0, 1, 1, 0], scale: [1.6, 1, 1, 1.25] }}
            transition={{ duration: total, times: [0, 0.45 / total, holdEnd, 1], ease: "easeInOut" }}
          />
        )}

        {mrHarts && (
          <>
            {sparks.map((p, i) => (
              <motion.span
                key={i}
                className="absolute left-1/2 top-1/2 rounded-full"
                style={{ width: p.s, height: p.s, background: "#ffd166", boxShadow: "0 0 10px #ffd166" }}
                initial={{ x: 0, y: 0, opacity: 0 }}
                animate={{ x: p.x, y: p.y, opacity: [0, 1, 0] }}
                transition={{ duration: 1.4, delay: p.delay, ease: [0.22, 1, 0.36, 1] }}
              />
            ))}
            <motion.p
              className="absolute inset-x-0 top-[18%] text-center font-display text-[42px] uppercase leading-none tracking-[0.12em] sm:text-[64px]"
              style={{ color: "#ffd166", textShadow: "0 0 26px rgb(255 209 102 / 0.9), -2px 1px 0 rgb(255 93 143 / 0.6)" }}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: [0, 1, 1, 0], scale: [0.5, 1.08, 1, 1] }}
              transition={{ duration: total, times: [0, 0.18, holdEnd, 1], ease: [0.34, 1.56, 0.64, 1] }}
            >
              {RAREST_CALLOUT}
            </motion.p>
          </>
        )}
      </div>
    </AnimatePresence>
  );
}
