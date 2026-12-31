"use client";
import type { TierId } from "@/lib/tiers";

export const SOUND_KEY = "biollion:sound";
export const PREFS_EVENT = "biollion:prefs";

export function isSoundOn(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) === "on";
  } catch {
    return false;
  }
}

export function setSoundOn(on: boolean) {
  try {
    localStorage.setItem(SOUND_KEY, on ? "on" : "off");
  } catch {
  }
  if (!on) hum(false);
  window.dispatchEvent(new Event(PREFS_EVENT));
}

let ctx: AudioContext | null = null;
let out: GainNode | null = null;

function audio(force = false): { ac: AudioContext; dest: GainNode } | null {
  if (typeof window === "undefined" || (!force && !isSoundOn())) return null;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      out = ctx.createGain();
      out.gain.value = 0.7;
      out.connect(ctx.destination);
    }
    if (ctx.state === "suspended") void ctx.resume();
    return { ac: ctx, dest: out! };
  } catch {
    return null;
  }
}

interface Tone {
  freq: number;
  to?: number;
  at?: number;
  dur: number;
  type?: OscillatorType;
  gain?: number;
  attack?: number;
}

function tone({ ac, dest }: { ac: AudioContext; dest: AudioNode }, t: Tone) {
  const t0 = ac.currentTime + (t.at ?? 0);
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = t.type ?? "sine";
  o.frequency.setValueAtTime(t.freq, t0);
  if (t.to) o.frequency.exponentialRampToValueAtTime(t.to, t0 + t.dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(t.gain ?? 0.15, t0 + (t.attack ?? 0.01));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + t.dur);
  o.connect(g).connect(dest);
  o.start(t0);
  o.stop(t0 + t.dur + 0.05);
}

const PING: Record<TierId, { freq: number; echoes: number }> = {
  plankton: { freq: 880, echoes: 1 },
  goldfish: { freq: 784, echoes: 1 },
  schooler: { freq: 698, echoes: 2 },
  rare: { freq: 622, echoes: 2 },
  deepcut: { freq: 523, echoes: 3 },
  mrharts: { freq: 440, echoes: 4 },
};

export function ping(tier: TierId, force = false) {
  const a = audio(force);
  if (!a) return;
  const p = PING[tier];
  for (let i = 0; i <= p.echoes; i++) {
    tone(a, { freq: p.freq, to: p.freq * 0.985, at: i * 0.32, dur: 1.1 - i * 0.15, gain: 0.16 / (i * 1.8 + 1), attack: 0.005 });
  }
  if (tier === "mrharts") {
    [880, 1109, 1319, 1760].forEach((f, i) => tone(a, { freq: f, at: 0.15 + i * 0.09, dur: 0.6, type: "triangle", gain: 0.05 }));
  }
}

export function bubbles() {
  const a = audio();
  if (!a) return;
  for (let i = 0; i < 4; i++) {
    const f = 380 + Math.random() * 500;
    tone(a, { freq: f, to: f * 1.9, at: i * 0.055 + Math.random() * 0.03, dur: 0.08, gain: 0.05 });
  }
}

export function nope() {
  const a = audio();
  if (!a) return;
  tone(a, { freq: 210, to: 160, dur: 0.16, type: "triangle", gain: 0.06 });
}

export function thud() {
  const a = audio();
  if (!a) return;
  tone(a, { freq: 150, to: 50, dur: 0.5, gain: 0.2, attack: 0.004 });
}

export function unlock() {
  const a = audio();
  if (!a) return;
  [523, 659, 784, 1047].forEach((f, i) => tone(a, { freq: f, at: i * 0.1, dur: 0.5, type: "triangle", gain: 0.07 }));
}

let humNodes: { stop: () => void } | null = null;

export function hum(on: boolean) {
  if (!on) {
    humNodes?.stop();
    humNodes = null;
    return;
  }
  const a = audio();
  if (!a || humNodes) return;
  const { ac, dest } = a;
  const g = ac.createGain();
  const lp = ac.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 320;
  g.gain.setValueAtTime(0.0001, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.05, ac.currentTime + 2.5);
  lp.connect(g).connect(dest);
  const oscs = [55, 55.6, 110.3].map((f) => {
    const o = ac.createOscillator();
    o.frequency.value = f;
    o.connect(lp);
    o.start();
    return o;
  });
  humNodes = {
    stop: () => {
      const t = ac.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1);
      oscs.forEach((o) => o.stop(t + 1.05));
    },
  };
}
