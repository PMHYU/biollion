"use client";

import { animate, useMotionValue, type MotionValue } from "motion/react";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { DEFAULT_TUNING, EASES, descentDuration, type DescentTuning } from "@/lib/depth";
import { useReducedMotionPref, type MotionPref } from "@/lib/use-reduced-motion-pref";

interface DepthContextValue {
  depth: MotionValue<number>;
  target: number;
  reducedMotion: boolean;
  fadeKey: number;
}

const DepthContext = createContext<DepthContextValue | null>(null);

export function useDepth(): DepthContextValue {
  const ctx = useContext(DepthContext);
  if (!ctx) throw new Error("useDepth must be used inside <DepthProvider>");
  return ctx;
}

export function useOptionalDepth(): DepthContextValue | null {
  return useContext(DepthContext);
}

interface Props {
  depth: number;
  instant?: boolean;
  tuning?: DescentTuning;
  motionPref?: MotionPref;
  onSettled?: (depth: number) => void;
  children: ReactNode;
}

export function DepthProvider({
  depth: target,
  instant = false,
  tuning = DEFAULT_TUNING,
  motionPref,
  onSettled,
  children,
}: Props) {
  const depth = useMotionValue(target);
  const reducedMotion = useReducedMotionPref(motionPref);
  const [fadeKey, setFadeKey] = useState(0);
  const onSettledRef = useRef(onSettled);
  onSettledRef.current = onSettled;

  useEffect(() => {
    const from = depth.get();
    if (from === target) return;

    if (instant) {
      depth.jump(target);
      return;
    }
    if (reducedMotion) {
      depth.jump(target);
      setFadeKey((k) => k + 1);
      onSettledRef.current?.(target);
      return;
    }

    const duration = descentDuration(target - from, tuning);
    const controls =
      tuning.ease === "spring"
        ? animate(depth, target, { type: "spring", duration, bounce: 0.18 })
        : animate(depth, target, {
            duration,
            ease: tuning.ease === "linear" ? "linear" : [...EASES[tuning.ease]],
          });
    controls.then(() => onSettledRef.current?.(target));
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, instant, reducedMotion, depth]);

  return (
    <DepthContext.Provider value={{ depth, target, reducedMotion, fadeKey }}>
      {children}
    </DepthContext.Provider>
  );
}
