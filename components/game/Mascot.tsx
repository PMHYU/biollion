"use client";

import { motion, useAnimationControls } from "motion/react";
import { useEffect, useState } from "react";
import { Submarine } from "./Submarine";
import type { ItemTier } from "@/lib/tiers";

export interface MascotCue {
  tier: ItemTier;
  key: number;
}

const BASE_BOTTOM = 118;
const GOLD = "#ffd166";
const IDLE_COLOR = "#ffb347";

export function Mascot({ cue, reducedMotion }: { cue: MascotCue | null; reducedMotion?: boolean }) {
  const controls = useAnimationControls();
  const [gold, setGold] = useState(false);
  const [lightsOut, setLightsOut] = useState(false);

  useEffect(() => {
    if (!cue) return;
    let cancelled = false;
    const run = async () => {
      if (reducedMotion) return;
      if (cue.tier === "miss") {
        setLightsOut(true);
        window.setTimeout(() => setLightsOut(false), 2200);
        await controls.start({ rotate: [0, 18, 10], y: [0, 6, 4], transition: { duration: 0.8, ease: "easeOut" } });
        await controls.start({ rotate: 0, y: 0, transition: { duration: 1.2, delay: 0.6 } });
        return;
      }
      if (cue.tier === "mrharts") {
        setGold(true);
        const toCenter = -(window.innerHeight / 2 - BASE_BOTTOM - 40);
        await controls.start({ y: toCenter, scale: 1.7, rotate: -20, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } });
        await controls.start({
          rotate: [-20, 700],
          y: [toCenter, toCenter + 30, toCenter],
          transition: { duration: 1.7, ease: [0.65, 0, 0.35, 1] },
        });
        await controls.start({ rotate: 720, transition: { duration: 0.2 } });
        await controls.start({ y: 0, scale: 1, rotate: 720, transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } });
        controls.set({ rotate: 0 });
        if (!cancelled) window.setTimeout(() => setGold(false), 2500);
        return;
      }
      const big = cue.tier === "deepcut" || cue.tier === "rare";
      await controls.start({
        rotate: [0, -75, -70, -75],
        y: [0, 14, 8, big ? 22 : 12],
        transition: { duration: 0.9, ease: "easeInOut" },
      });
      await controls.start({ rotate: 0, y: 0, transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } });
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [cue, controls, reducedMotion]);

  return (
    <div
      className="pointer-events-none fixed left-1/2 z-[45] -translate-x-1/2"
      style={{ bottom: BASE_BOTTOM }}
      aria-hidden="true"
    >
      <motion.div animate={controls} style={{ originX: 0.5, originY: 0.5 }}>
        <div className={reducedMotion ? undefined : "creature-bob"}>
          <Submarine color={gold ? GOLD : IDLE_COLOR} lit={!lightsOut} className="w-[84px] overflow-visible" />
          {gold && (
            <div className="absolute inset-0 -z-10 rounded-full bg-[radial-gradient(circle,rgb(255_209_102/0.55),transparent_65%)] blur-md" />
          )}
        </div>
      </motion.div>
    </div>
  );
}
