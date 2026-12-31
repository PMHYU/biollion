"use client";

import { motion, useAnimationControls } from "motion/react";
import { useEffect, useState } from "react";
import { DescentFX, SHAKE, shakeKeyframes, type FxCue } from "@/components/game/DescentFX";
import { Mascot, type MascotCue } from "@/components/game/Mascot";
import type { TierId } from "@/lib/tiers";
import { DepthCounter } from "@/components/DepthCounter";
import { DepthGauge } from "@/components/DepthGauge";
import { DepthProvider } from "@/components/ocean/DepthProvider";
import { Ocean } from "@/components/ocean/Ocean";
import type { OceanStats } from "@/components/ocean/OceanCanvas";
import { DEFAULT_TUNING, MAX_DEPTH, formatDepth, type DescentTuning, type EasePreset } from "@/lib/depth";
import type { MotionPref } from "@/lib/use-reduced-motion-pref";

const DROPS = [
  { tier: "plankton" as TierId, label: "Plankton", pts: 10, color: "text-tier-plankton" },
  { tier: "goldfish" as TierId, label: "Goldfish", pts: 20, color: "text-tier-goldfish" },
  { tier: "schooler" as TierId, label: "Schooler", pts: 40, color: "text-tier-schooler" },
  { tier: "rare" as TierId, label: "Rare", pts: 60, color: "text-tier-rare" },
  { tier: "deepcut" as TierId, label: "Deep cut", pts: 80, color: "text-tier-deepcut" },
  { tier: "mrharts" as TierId, label: "Mr. Harts", pts: 100, color: "text-tier-mrharts" },
];

const JUMPS = [
  { label: "Surface", m: 0 },
  { label: "Sunlit", m: 100 },
  { label: "Twilight", m: 600 },
  { label: "Midnight", m: 2500 },
  { label: "Abyssal", m: 5000 },
  { label: "Hadal", m: 6500 },
  { label: "Floor", m: MAX_DEPTH },
];

const clampDepth = (m: number) => Math.min(MAX_DEPTH, Math.max(0, m));

export function OceanPlayground() {
  const [target, setTarget] = useState(0);
  const [instant, setInstant] = useState(false);
  const [tuning, setTuning] = useState<DescentTuning>(DEFAULT_TUNING);
  const [density, setDensity] = useState(1);
  const [motionPref, setMotionPref] = useState<MotionPref>("system");
  const [scanlines, setScanlines] = useState(true);
  const [labels, setLabels] = useState(true);
  const [stats, setStats] = useState<OceanStats>({ fps: 0, particles: 0, drawMs: 0 });
  const [open, setOpen] = useState(true);
  const [copied, setCopied] = useState(false);
  const [fx, setFx] = useState<FxCue | null>(null);
  const [mascot, setMascot] = useState<MascotCue | null>(null);
  const shake = useAnimationControls();

  const dropTier = (tier: TierId, pts: number) => {
    go(target + pts * 10);
    const key = Date.now();
    setFx({ tier, key });
    setMascot({ tier, key });
    if (SHAKE[tier] > 0 && motionPref !== "reduce") {
      window.setTimeout(() => void shake.start(shakeKeyframes(SHAKE[tier])), tier === "mrharts" ? 650 : 250);
    }
  };

  useEffect(() => {
    if (window.innerWidth < 640) setOpen(false);
  }, []);

  const go = (m: number, jump = false) => {
    setInstant(jump);
    setTarget(clampDepth(Math.round(m)));
  };

  const copySettings = async () => {
    const json = JSON.stringify({ tuning, density, scanlines }, null, 2);
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      window.prompt("Copy these settings:", json);
    }
  };

  return (
    <DepthProvider depth={target} instant={instant} tuning={tuning} motionPref={motionPref}>
      <Ocean density={density} scanlines={scanlines} labels={labels} onStats={setStats} />
      <DescentFX cue={fx} reducedMotion={motionPref === "reduce"} />
      <Mascot cue={mascot} reducedMotion={motionPref === "reduce"} />
      <motion.div animate={shake}>

      <main className="relative z-10 flex min-h-dvh flex-col justify-between p-3 sm:p-5">
        <header className="flex items-start justify-between gap-3 pr-10 sm:pr-40">
          <DepthCounter />
          <div className="glass px-3 py-2 text-right font-display text-[14px] leading-tight text-drift">
            <div>
              <span className="text-foam">{stats.fps || "–"}</span> fps
            </div>
            <div>
              <span className="text-foam">{stats.drawMs.toFixed(1)}</span> ms/frame
            </div>
            <div>
              <span className="text-foam">{stats.particles}</span> particles
            </div>
          </div>
        </header>

        <section className="glass relative z-30 mx-auto w-full max-w-2xl text-sm" aria-label="Ocean controls">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="flex w-full items-center justify-between px-4 py-2.5 font-display text-[16px] uppercase tracking-[0.25em] text-drift hover:text-foam"
          >
            <span>Ocean playground</span>
            <span aria-hidden="true">{open ? "▾" : "▴"}</span>
          </button>

          {open && (
            <div className="flex max-h-[46dvh] flex-col sm:max-h-[52dvh] gap-4 overflow-y-auto border-t border-line px-4 pb-4 pt-3">
              <div>
                <label htmlFor="depth" className="label-caps flex justify-between text-[12px]">
                  <span>Depth (jumps, no animation)</span>
                  <span className="text-foam tabular-nums">{formatDepth(target)}</span>
                </label>
                <input
                  id="depth"
                  type="range"
                  min={0}
                  max={MAX_DEPTH}
                  step={10}
                  value={target}
                  onChange={(e) => go(Number(e.target.value), true)}
                  className="mt-2 w-full accent-lumen"
                />
              </div>

              <div>
                <p className="label-caps mb-2 text-[12px]">Descend by tier (with that tier&apos;s effects)</p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {DROPS.map((d) => (
                    <button
                      key={d.label}
                      type="button"
                      onClick={() => dropTier(d.tier, d.pts)}
                      className="rounded-sm border border-line bg-shallow/70 px-2 py-2 font-display leading-tight hover:border-lumen/60"
                    >
                      <span className={`block text-[15px] uppercase tracking-widest ${d.color}`}>{d.label}</span>
                      <span className="block text-[14px] text-drift">+{d.pts * 10} m</span>
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <SmallButton onClick={() => go(target - 500)}>−500 m</SmallButton>
                  <SmallButton onClick={() => go(target + 2000)}>+2,000 m</SmallButton>
                  <SmallButton onClick={() => go(0)}>Ascend to surface</SmallButton>
                  <SmallButton onClick={() => go(MAX_DEPTH)}>Perfect dive (7,000 m)</SmallButton>
                </div>
              </div>

              <div>
                <p className="label-caps mb-2 text-[12px]">Jump to</p>
                <div className="flex flex-wrap gap-2">
                  {JUMPS.map((j) => (
                    <SmallButton key={j.label} onClick={() => go(j.m, true)}>
                      {j.label}
                    </SmallButton>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Range
                  id="min-dur"
                  label="Small-drop duration"
                  value={tuning.minDuration}
                  min={0.3}
                  max={4}
                  step={0.1}
                  unit="s"
                  onChange={(v) => setTuning((t) => ({ ...t, minDuration: v, maxDuration: Math.max(v, t.maxDuration) }))}
                />
                <Range
                  id="max-dur"
                  label="1,000 m drop duration"
                  value={tuning.maxDuration}
                  min={0.5}
                  max={6}
                  step={0.1}
                  unit="s"
                  onChange={(v) => setTuning((t) => ({ ...t, maxDuration: v, minDuration: Math.min(v, t.minDuration) }))}
                />
                <Range
                  id="density"
                  label="Particle density"
                  value={density}
                  min={0}
                  max={2.5}
                  step={0.1}
                  unit="×"
                  onChange={setDensity}
                />
                <div className="grid grid-cols-2 gap-3">
                  <Select
                    id="ease"
                    label="Easing"
                    value={tuning.ease}
                    options={[
                      ["io", "Ease in-out"],
                      ["out", "Ease out"],
                      ["spring", "Spring"],
                      ["linear", "Linear"],
                    ]}
                    onChange={(v) => setTuning((t) => ({ ...t, ease: v as EasePreset }))}
                  />
                  <Select
                    id="motion"
                    label="Motion"
                    value={motionPref}
                    options={[
                      ["system", "System"],
                      ["reduce", "Reduced"],
                      ["full", "Full"],
                    ]}
                    onChange={(v) => setMotionPref(v as MotionPref)}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <Toggle id="scan" label="Scanlines" checked={scanlines} onChange={setScanlines} />
                <Toggle id="labels" label="Depth labels" checked={labels} onChange={setLabels} />
                <button
                  type="button"
                  onClick={copySettings}
                  className="ml-auto rounded-sm border border-coral/60 px-3 py-1.5 font-display text-[15px] uppercase tracking-widest text-coral hover:bg-coral/10"
                >
                  {copied ? "Copied!" : "Copy settings"}
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      <DepthGauge />
      </motion.div>
    </DepthProvider>
  );
}

function SmallButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-sm border border-line bg-shallow/70 px-2.5 py-1.5 font-display text-[15px] tracking-wide text-foam/90 hover:border-lumen/60"
    >
      {children}
    </button>
  );
}

function Range(props: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <label htmlFor={props.id} className="label-caps flex justify-between text-[12px]">
        <span>{props.label}</span>
        <span className="text-foam tabular-nums">
          {props.value.toFixed(1)}
          {props.unit}
        </span>
      </label>
      <input
        id={props.id}
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
        className="mt-1.5 w-full accent-lumen"
      />
    </div>
  );
}

function Select(props: {
  id: string;
  label: string;
  value: string;
  options: [string, string][];
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label htmlFor={props.id} className="label-caps block text-[12px]">
        {props.label}
      </label>
      <select
        id={props.id}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className="mt-1 w-full rounded-sm border border-line bg-shallow px-2 py-1.5 text-foam"
      >
        {props.options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </div>
  );
}

function Toggle(props: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label htmlFor={props.id} className="flex cursor-pointer items-center gap-2 text-foam/90">
      <input
        id={props.id}
        type="checkbox"
        checked={props.checked}
        onChange={(e) => props.onChange(e.target.checked)}
        className="h-4 w-4 accent-lumen"
      />
      {props.label}
    </label>
  );
}
