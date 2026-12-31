"use client";

import { motion } from "motion/react";
import { useMemo } from "react";

interface Props {
  text: string;
  from: DOMRect;
  distance?: number;
  reducedMotion?: boolean;
  onDone?: () => void;
}

export function SinkingWord({ text, from, distance, reducedMotion, onDone }: Props) {
  const fall = distance ?? Math.min(420, window.innerHeight * 0.5);
  const bubbles = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => ({
        x: (Math.random() - 0.5) * 50,
        delay: 0.15 + i * 0.13,
        size: 3 + Math.random() * 5,
        rise: 40 + Math.random() * 60,
      })),
    [],
  );

  const left = from.left + 14;
  const top = from.top + from.height / 2 - 16;

  if (reducedMotion) {
    return (
      <motion.span
        aria-hidden="true"
        className="pointer-events-none fixed z-40 font-display text-[28px] text-lumen glow-text"
        style={{ left, top }}
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.6 }}
        onAnimationComplete={onDone}
      >
        {text}
      </motion.span>
    );
  }

  return (
    <div aria-hidden="true" className="pointer-events-none fixed z-40" style={{ left, top }}>
      <motion.span
        className="block whitespace-nowrap font-display text-[28px] text-lumen glow-text"
        initial={{ y: 0, rotate: 0, opacity: 1 }}
        animate={{
          y: [0, -10, fall * 0.35, fall],
          rotate: [0, -4, 3, -2, 1],
          opacity: [1, 1, 1, 0],
        }}
        transition={{ duration: 1.7, times: [0, 0.12, 0.5, 1], ease: [0.45, 0, 0.75, 1] }}
        onAnimationComplete={onDone}
      >
        {text}
      </motion.span>
      {bubbles.map((b, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full border border-[rgb(210_245_255/0.7)]"
          style={{ left: 20 + b.x, top: 10, width: b.size, height: b.size }}
          initial={{ opacity: 0, y: 0 }}
          animate={{ opacity: [0, 0.9, 0], y: [fall * (i / 10), fall * (i / 10) - b.rise] }}
          transition={{ duration: 1.1, delay: b.delay, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}
