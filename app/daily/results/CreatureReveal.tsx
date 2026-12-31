"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { CreatureSvg } from "@/components/creatures/CreatureSvg";
import { CREATURE_BY_ID } from "@/lib/creatures";
import { unlock } from "@/lib/sound";
import { useReducedMotionPref } from "@/lib/use-reduced-motion-pref";

export function CreatureReveal({ ids }: { ids: string[] }) {
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotionPref();
  const id = ids[index];
  const info = id ? CREATURE_BY_ID.get(id) : undefined;

  useEffect(() => {
    if (id) unlock();
  }, [id]);

  return (
    <AnimatePresence>
      {info && (
        <motion.div
          key={id}
          role="dialog"
          aria-modal="true"
          aria-labelledby="reveal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-abyss/85 px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="w-full max-w-sm text-center">
            <motion.div
              initial={reduced ? { opacity: 0 } : { x: "-60vw", opacity: 0, filter: "brightness(0)" }}
              animate={{ x: 0, opacity: 1, filter: "brightness(1)" }}
              transition={{ duration: reduced ? 0.4 : 2.2, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto w-48"
            >
              <CreatureSvg id={info.id} />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduced ? 0.2 : 1.6, duration: 0.5 }}
            >
              <p className="label-caps mt-4 text-[13px] text-tier-mrharts">New specimen · {info.unlockStreak}-day streak</p>
              <h2 id="reveal-title" className="mt-1 font-display text-[42px] uppercase leading-none text-foam glow-text">
                {info.name}
              </h2>
              <p className="text-[12px] italic text-drift">{info.latin}</p>
              <p className="mt-3 text-[13px] leading-relaxed text-foam/85">{info.fact}</p>
              <button
                type="button"
                autoFocus
                onClick={() => setIndex((i) => i + 1)}
                className="mt-5 w-full border-2 border-coral bg-coral/20 py-2.5 font-display text-[22px] uppercase tracking-[0.2em] text-coral hover:bg-coral/30"
              >
                {index < ids.length - 1 ? "Next specimen" : "Add to jar"}
              </button>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
