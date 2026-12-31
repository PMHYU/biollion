"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { PREFS_EVENT } from "@/lib/sound";

export type MotionPref = "system" | "reduce" | "full";

export const MOTION_PREF_KEY = "biollion:motion";

export function readStoredPref(): MotionPref {
  try {
    const v = localStorage.getItem(MOTION_PREF_KEY);
    return v === "reduce" || v === "full" ? v : "system";
  } catch {
    return "system";
  }
}

export function useReducedMotionPref(override?: MotionPref): boolean {
  const system = useReducedMotion();
  const [stored, setStored] = useState<MotionPref>("system");

  useEffect(() => {
    setStored(readStoredPref());
    const onStorage = (e: StorageEvent) => {
      if (e.key === MOTION_PREF_KEY) setStored(readStoredPref());
    };
    const onPrefs = () => setStored(readStoredPref());
    window.addEventListener("storage", onStorage);
    window.addEventListener(PREFS_EVENT, onPrefs);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(PREFS_EVENT, onPrefs);
    };
  }, []);

  const pref = override && override !== "system" ? override : stored;
  if (pref === "reduce") return true;
  if (pref === "full") return false;
  return Boolean(system);
}

export function setMotionPref(pref: MotionPref) {
  try {
    if (pref === "system") localStorage.removeItem(MOTION_PREF_KEY);
    else localStorage.setItem(MOTION_PREF_KEY, pref);
  } catch {
  }
  window.dispatchEvent(new Event(PREFS_EVENT));
}
