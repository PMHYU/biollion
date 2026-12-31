"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

interface Props {
  eyebrow?: ReactNode;
  text: string;
  children?: ReactNode;
  cardKey?: string;
  reducedMotion?: boolean;
}

export function PromptCard({ eyebrow, text, children, cardKey, reducedMotion }: Props) {
  return (
    <motion.section
      key={cardKey}
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 46, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="glass w-full max-w-xl px-5 py-4 sm:px-6 sm:py-5"
    >
      {eyebrow && <p className="label-caps text-[12px] tracking-[0.22em] text-coral/90">{eyebrow}</p>}
      <h1 className="mt-2 font-display text-[27px] leading-[1.12] text-foam sm:text-[32px]">{text}</h1>
      {children}
    </motion.section>
  );
}
