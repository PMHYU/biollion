"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  seconds: number;
  remainingMs: number;
  running: boolean;
  onExpire: () => void;
  urgentAt?: number;
}

const R = 18;
const C = 2 * Math.PI * R;

export function TimerRing({ seconds, remainingMs, running, onExpire, urgentAt = 5 }: Props) {
  const [left, setLeft] = useState(remainingMs / 1000);
  const expired = useRef(false);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    if (!running) return;
    const end = performance.now() + remainingMs;
    let raf = 0;
    const tick = () => {
      const l = Math.max(0, (end - performance.now()) / 1000);
      setLeft(l);
      if (l <= 0) {
        if (!expired.current) {
          expired.current = true;
          onExpireRef.current();
        }
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const backup = window.setInterval(tick, 500);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(backup);
    };
  }, [running, remainingMs]);

  const urgent = left <= urgentAt;
  const frac = Math.min(1, left / seconds);
  return (
    <div
      className="relative grid h-12 w-12 shrink-0 place-items-center"
      role="timer"
      aria-label={`${Math.ceil(left)} seconds left`}
    >
      <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="22" cy="22" r={R} fill="rgb(11 21 38 / 0.85)" stroke="rgb(27 44 71)" strokeWidth="3" />
        <circle
          cx="22"
          cy="22"
          r={R}
          fill="none"
          stroke={urgent ? "#ff5d8f" : "#4de3ff"}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - frac)}
          style={{ filter: `drop-shadow(0 0 4px ${urgent ? "rgb(255 93 143 / 0.7)" : "rgb(77 227 255 / 0.6)"})` }}
        />
      </svg>
      <span className={`relative font-display text-[20px] tabular-nums ${urgent ? "text-coral" : "text-lumen"}`}>
        {Math.ceil(left)}
      </span>
    </div>
  );
}
