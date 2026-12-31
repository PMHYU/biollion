"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";

interface Props {
  seconds: number;
  running: boolean;
  onExpire: () => void;
  urgentAt?: number;
}

export function TimerBar({ seconds, running, onExpire, urgentAt = 5 }: Props) {
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    if (!running) return;
    const end = performance.now() + left * 1000;
    const id = window.setInterval(() => {
      const remaining = Math.max(0, (end - performance.now()) / 1000);
      setLeft(remaining);
      if (remaining <= 0) {
        window.clearInterval(id);
        onExpire();
      }
    }, 100);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const urgent = left <= urgentAt;
  return (
    <div className="mb-2 flex items-center gap-2" role="timer" aria-label={`${Math.ceil(left)} seconds left`}>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
        <motion.div
          className={`h-full origin-left rounded-full ${urgent ? "bg-coral" : "bg-lumen"}`}
          style={{ scaleX: left / seconds }}
          transition={{ duration: 0.1, ease: "linear" }}
        />
      </div>
      <span className={`w-7 text-right font-display text-[18px] tabular-nums ${urgent ? "text-coral" : "text-drift"}`}>
        {Math.ceil(left)}
      </span>
    </div>
  );
}
