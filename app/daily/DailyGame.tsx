"use client";

import { AnimatePresence, motion, useAnimationControls } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { DepthCounter } from "@/components/DepthCounter";
import { DepthGauge } from "@/components/DepthGauge";
import { AnswerInput, type AnswerInputHandle } from "@/components/game/AnswerInput";
import { DescentFX, SHAKE, shakeKeyframes, type FxCue } from "@/components/game/DescentFX";
import { Mascot, type MascotCue } from "@/components/game/Mascot";
import { PromptCard } from "@/components/game/PromptCard";
import { SinkingWord } from "@/components/game/SinkingWord";
import { TierBadge } from "@/components/game/TierBadge";
import { TimerRing } from "@/components/game/TimerRing";
import { DepthProvider } from "@/components/ocean/DepthProvider";
import { Ocean } from "@/components/ocean/Ocean";
import { SurfaceScene } from "@/components/ocean/SurfaceScene";
import { subtopicLabel } from "@/content/syllabus";
import { APP_NAME } from "@/lib/brand";
import { METRES_PER_POINT } from "@/lib/depth";
import * as sfx from "@/lib/sound";
import { PROMPT_SECONDS, PROMPTS_PER_DAY, TIER_BY_ID, type ItemTier, type TierId } from "@/lib/tiers";
import { useReducedMotionPref } from "@/lib/use-reduced-motion-pref";
import {
  expireDailyPrompt,
  finishDailyRun,
  serveDailyPrompt,
  startDailyRun,
  submitDailyAnswer,
  type ClientItem,
  type ServedPrompt,
} from "./actions";

type Phase = "intro" | "loading" | "asking" | "locked" | "missed" | "finishing" | "error";

const MISS_DRIFT_METRES = 6;

interface Props {
  diveNumber: number;
  resuming: boolean;
  specimens: string[];
}

export function DailyGame({ diveNumber, resuming, specimens }: Props) {
  const router = useRouter();
  const reducedMotion = useReducedMotionPref();
  const [phase, setPhase] = useState<Phase>("intro");
  const [runId, setRunId] = useState<string | null>(null);
  const [items, setItems] = useState<ClientItem[]>([]);
  const [prompt, setPrompt] = useState<ServedPrompt | null>(null);
  const [lockedInfo, setLockedInfo] = useState<{ tier: TierId; points: number; canonical: string; wasFuzzy: boolean } | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [inputLocked, setInputLocked] = useState(false);
  const [sinking, setSinking] = useState<{ text: string; rect: DOMRect; distance: number; key: number } | null>(null);
  const [fxCue, setFxCue] = useState<FxCue | null>(null);
  const [mascotCue, setMascotCue] = useState<MascotCue | null>(null);
  const shakeControls = useAnimationControls();
  const scoreControls = useAnimationControls();
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [timerKey, setTimerKey] = useState(0);
  const inputRef = useRef<AnswerInputHandle>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const busy = useRef(false);

  const totalPoints = items.reduce((n, i) => n + (i.tier && i.tier !== "miss" ? i.points : 0), 0);
  const misses = items.filter((i) => i.status === "missed").length;
  const depth = totalPoints * METRES_PER_POINT + misses * MISS_DRIFT_METRES;

  const updateItem = (position: number, patch: Partial<ClientItem>) =>
    setItems((list) => list.map((i) => (i.position === position ? { ...i, ...patch } : i)));

  const finish = useCallback(
    async (id: string) => {
      setPhase("finishing");
      sfx.hum(false);
      try {
        const res = await finishDailyRun(id);
        const q = res.newCreatures.length ? `?new=${res.newCreatures.join(",")}` : "";
        router.push(`/daily/results${q}`);
      } catch {
        setError("Couldn't save your dive. Check your connection and try again.");
        setPhase("error");
      }
    },
    [router],
  );

  const serve = useCallback(
    async (id: string, position: number) => {
      setPhase("loading");
      setHint(null);
      setLockedInfo(null);
      setInputLocked(false);
      try {
        const p = await serveDailyPrompt(id, position);
        setPrompt(p);
        setTimerKey((k) => k + 1);
        if (p.status === "missed") {
          updateItem(position, { status: "missed", tier: "miss", points: 0 });
          setPhase("missed");
        } else {
          updateItem(position, { status: "open" });
          inputRef.current?.clear();
          setPhase("asking");
        }
      } catch {
        setError("Couldn't load the next prompt. Check your connection and try again.");
        setPhase("error");
      }
    },
    [],
  );

  const continueRun = useCallback(
    async (id: string, list: ClientItem[]) => {
      const next = list.find((i) => i.status === "open" || i.status === "unserved");
      if (next) await serve(id, next.position);
      else await finish(id);
    },
    [serve, finish],
  );

  const begin = async () => {
    if (busy.current) return;
    busy.current = true;
    setPhase("loading");
    try {
      const res = await startDailyRun();
      if (res.finished) {
        router.push("/daily/results");
        return;
      }
      setRunId(res.runId);
      setItems(res.items);
      sfx.hum(true);
      await continueRun(res.runId, res.items);
    } catch {
      setError("Couldn't start today's dive. Check your connection and try again.");
      setPhase("error");
    } finally {
      busy.current = false;
    }
  };

  const submit = async (text: string, rect: DOMRect) => {
    if (phase !== "asking" || !runId || !prompt || busy.current) return;
    busy.current = true;
    sfx.bubbles();
    try {
      const r = await submitDailyAnswer(runId, prompt.position, text);
      if (r.status === "accepted") {
        const t = TIER_BY_ID[r.tier];
        sfx.ping(r.tier);
        updateItem(prompt.position, { status: "answered", tier: r.tier, points: r.points });
        setLockedInfo({ tier: r.tier, points: r.points, canonical: r.canonical, wasFuzzy: r.wasFuzzy });
        setSinking({ text, rect, distance: 140 + r.points * 2.6, key: Date.now() });
        setFxCue({ tier: r.tier, key: Date.now() });
        setMascotCue({ tier: r.tier, key: Date.now() });
        if (!reducedMotion && SHAKE[r.tier] > 0) {
          window.setTimeout(() => void shakeControls.start(shakeKeyframes(SHAKE[r.tier])), r.tier === "mrharts" ? 650 : 250);
        }
        if (!reducedMotion && r.points >= 60) {
          void scoreControls.start({
            scale: [1, 1.4, 1],
            rotate: [0, -2, 0],
            color: ["#ff5d8f", t.hex, "#ff5d8f"],
            transition: { duration: 0.7, times: [0, 0.35, 1] },
          });
        }
        setAnnouncement(`${t.name} tier, ${r.points} points. ${r.wasFuzzy ? `Accepted as ${r.canonical}.` : ""}`);
        setPhase("locked");
      } else if (r.status === "rejected" || r.status === "duplicate") {
        sfx.nope();
        inputRef.current?.shake();
        inputRef.current?.clearIf(text);
        setHint(r.message);
        setAnnouncement(r.message);
      } else if (r.status === "too-many") {
        setHint(r.message);
        setInputLocked(true);
      } else if (r.status === "expired") {
        sfx.thud();
        updateItem(prompt.position, { status: "missed", tier: "miss", points: 0 });
        setPhase("missed");
      } else {
        const res = await startDailyRun();
        setItems(res.items);
        await continueRun(runId, res.items);
      }
    } catch {
      setHint("Connection problem. Try again!");
    } finally {
      busy.current = false;
    }
  };

  const onTimeUp = useCallback(async () => {
    if (!runId || !prompt) return;
    try {
      const r = await expireDailyPrompt(runId, prompt.position);
      if (r.status === "missed") {
        sfx.thud();
        updateItem(prompt.position, { status: "missed", tier: "miss", points: 0 });
        setMascotCue({ tier: "miss", key: Date.now() });
        setAnnouncement("Time's up.");
        setPhase((p) => (p === "asking" ? "missed" : p));
      } else if (r.status === "open" && r.remainingMs > 0) {
        setPrompt((p) => (p ? { ...p, remainingMs: r.remainingMs } : p));
        setTimerKey((k) => k + 1);
      }
    } catch {
      window.setTimeout(() => void onTimeUp(), 1500);
    }
  }, [runId, prompt]);

  const next = useCallback(() => {
    if (!runId || !prompt || (phase !== "locked" && phase !== "missed")) return;
    setSinking(null);
    if (prompt.position >= PROMPTS_PER_DAY) void finish(runId);
    else void serve(runId, prompt.position + 1);
  }, [runId, prompt, phase, finish, serve]);

  useEffect(() => () => sfx.hum(false), []);

  useEffect(() => {
    if (phase !== "locked" && phase !== "missed") return;
    nextRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, next]);

  const position = prompt?.position ?? 0;
  const isLast = position >= PROMPTS_PER_DAY;

  return (
    <DepthProvider depth={depth}>
      <Ocean labels={phase === "intro"} specimens={specimens} />
      {phase === "intro" && <SurfaceScene />}
      <div className="sr-only" aria-live="assertive">
        {announcement}
      </div>

      <DescentFX cue={fxCue} reducedMotion={reducedMotion} />
      {phase !== "error" && <Mascot cue={mascotCue} reducedMotion={reducedMotion} />}

      <motion.div animate={shakeControls}>
      {phase !== "intro" && (
        <header className="fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-3 sm:p-5">
          <DepthCounter />
          <div className="glass flex flex-col items-end gap-1.5 px-3 py-2">
            <span className="label-caps text-[11px]">Score</span>
            <motion.span animate={scoreControls} className="inline-block font-display text-[28px] leading-none tabular-nums text-coral">
              {totalPoints}
            </motion.span>
            <ProgressStrip items={items} current={position} />
          </div>
        </header>
      )}

      <div className="hidden sm:block">{phase !== "intro" && <DepthGauge />}</div>

      <main className="relative z-10 mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center px-4 pb-56 pt-36">
        {phase === "intro" ? (
          <Intro diveNumber={diveNumber} resuming={resuming} onBegin={() => void begin()} />
        ) : phase === "error" ? (
          <div className="glass p-5 text-center">
            <p className="text-[14px] text-coral" role="alert">
              {error}
            </p>
            <button
              type="button"
              onClick={() => (runId ? void begin() : void begin())}
              className="mt-3 border-2 border-lumen/70 px-4 py-2 font-display text-[20px] uppercase tracking-[0.2em] text-lumen"
            >
              Try again
            </button>
          </div>
        ) : prompt ? (
          <PromptCard
            cardKey={`p${prompt.position}`}
            reducedMotion={reducedMotion}
            eyebrow={`Prompt ${prompt.position} of ${PROMPTS_PER_DAY} · ${subtopicLabel(prompt.subtopic)}`}
            text={prompt.text}
          >
            <AnimatePresence>
              {(phase === "locked" || phase === "missed") && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="mt-4 flex flex-col items-center border-t border-line pt-4 text-center"
                >
                  {phase === "locked" && lockedInfo ? (
                    <>
                      <TierBadge tier={lockedInfo.tier} points={lockedInfo.points} withBlurb reducedMotion={reducedMotion} />
                      <p className="mt-2 font-display text-[22px] text-foam">“{lockedInfo.canonical}”</p>
                      <p className="text-[13px] text-drift">
                        +{lockedInfo.points} pts · sink {lockedInfo.points * METRES_PER_POINT} m
                        {lockedInfo.wasFuzzy && " · accepted spelling"}
                      </p>
                    </>
                  ) : (
                    <>
                      <TierBadge tier={"miss" as ItemTier} />
                      <p className="mt-1 text-[13px] text-drift">No answer locked in. You drift a few metres.</p>
                    </>
                  )}
                  <button
                    ref={nextRef}
                    type="button"
                    onClick={next}
                    className="mt-4 w-full border-2 border-coral bg-coral/20 py-2.5 font-display text-[22px] uppercase tracking-[0.2em] text-coral hover:bg-coral/30"
                  >
                    {isLast ? "Surface for results ▲" : "Descend ▼"}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </PromptCard>
        ) : (
          <p className="font-display text-[22px] uppercase tracking-[0.2em] text-drift">
            {phase === "finishing" ? "Saving your dive…" : "Loading…"}
          </p>
        )}
        {phase === "finishing" && prompt && (
          <p className="mt-3 font-display text-[18px] uppercase tracking-[0.2em] text-drift">Saving your dive…</p>
        )}
      </main>
      </motion.div>

      {(phase === "asking" || phase === "loading") && prompt && (
        <AnswerInput
          ref={inputRef}
          reducedMotion={reducedMotion}
          disabled={phase !== "asking" || inputLocked}
          placeholder="type one answer…"
          onSubmit={(text, rect) => void submit(text, rect)}
          top={
            hint ? (
              <motion.p
                key={hint + timerKey}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-2 text-center text-[13px] text-coral"
                role="status"
              >
                {hint}
              </motion.p>
            ) : undefined
          }
          leading={
            phase === "asking" ? (
              <TimerRing
                key={`${prompt.position}-${timerKey}`}
                seconds={PROMPT_SECONDS}
                remainingMs={prompt.remainingMs}
                running
                onExpire={() => void onTimeUp()}
              />
            ) : undefined
          }
        />
      )}

      {sinking && (
        <SinkingWord
          key={sinking.key}
          text={sinking.text}
          from={sinking.rect}
          distance={sinking.distance}
          reducedMotion={reducedMotion}
          onDone={() => setSinking(null)}
        />
      )}
    </DepthProvider>
  );
}

function ProgressStrip({ items, current }: { items: ClientItem[]; current: number }) {
  return (
    <div className="flex gap-1" aria-label="Progress through today's prompts">
      {Array.from({ length: PROMPTS_PER_DAY }, (_, i) => {
        const item = items.find((it) => it.position === i + 1);
        const tier = item?.tier;
        const color =
          tier && tier !== "miss" ? TIER_BY_ID[tier].hex : tier === "miss" ? "#3d4f6e" : i + 1 === current ? "#e8f1ff" : "transparent";
        return (
          <span
            key={i}
            className={`h-2.5 w-2.5 border ${i + 1 === current && !tier ? "animate-pulse border-foam" : "border-line"}`}
            style={{ background: color }}
          />
        );
      })}
    </div>
  );
}

function Intro({ diveNumber, resuming, onBegin }: { diveNumber: number; resuming: boolean; onBegin: () => void }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="glass w-full p-5 text-center"
    >
      <p className="label-caps text-[13px]">
        {APP_NAME} · Dive #{diveNumber}
      </p>
      <h1 className="mt-2 font-display text-[44px] uppercase leading-none tracking-[0.06em] text-foam glow-text">
        The daily dive
      </h1>
      <p className="mt-3 font-display text-[19px] uppercase tracking-[0.15em] text-lumen">
        7 prompts · 25 seconds each · rarer answers sink deeper
      </p>
      <ul className="mt-4 space-y-1.5 text-left text-[13px] leading-relaxed text-foam/80">
        <li>• Type any correct answer. Not recognised? Keep trying until the timer runs out.</li>
        <li>• Your first accepted answer locks in. The fewer classmates who said it, the more points.</li>
        <li>• You can&apos;t use the same answer twice in one dive. One dive per day.</li>
      </ul>
      <button
        type="button"
        onClick={onBegin}
        className="mt-5 w-full border-2 border-coral bg-coral/20 py-3 font-display text-[26px] uppercase tracking-[0.2em] text-coral transition-colors hover:bg-coral/30"
      >
        {resuming ? "▼ Continue descent ▼" : "▼ Begin descent ▼"}
      </button>
      <Link href="/" className="mt-3 inline-block text-[12px] text-drift underline-offset-4 hover:underline">
        Back to home
      </Link>
    </motion.section>
  );
}
