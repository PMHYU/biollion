"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { DepthCounter } from "@/components/DepthCounter";
import { DepthGauge } from "@/components/DepthGauge";
import { AnswerInput, type AnswerInputHandle } from "@/components/game/AnswerInput";
import { PromptCard } from "@/components/game/PromptCard";
import { SinkingWord } from "@/components/game/SinkingWord";
import { TimerBar } from "@/components/game/TimerBar";
import { DepthProvider } from "@/components/ocean/DepthProvider";
import { Ocean } from "@/components/ocean/Ocean";
import { subtopicLabel } from "@/content/syllabus";
import { MAX_DEPTH, formatDepth } from "@/lib/depth";
import {
  STUDY_METRES_PER_CORRECT,
  studyQuery,
  type PublicQuestion,
  type StudyCheckResult,
  type StudyFilters,
  type StudyTimer,
} from "@/lib/study";
import { useReducedMotionPref } from "@/lib/use-reduced-motion-pref";
import * as sfx from "@/lib/sound";
import { checkStudyAnswer, nextStudyQuestion } from "../actions";

type Phase = "loading" | "asking" | "checking" | "feedback" | "done";

interface LogEntry {
  subtopic: string;
  correct: boolean;
}

export function StudyGame({ filters, timer }: { filters: StudyFilters; timer: StudyTimer }) {
  const [phase, setPhase] = useState<Phase>("loading");
  const [question, setQuestion] = useState<PublicQuestion | null>(null);
  const [result, setResult] = useState<StudyCheckResult | null>(null);
  const [asked, setAsked] = useState<string[]>([]);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [poolSize, setPoolSize] = useState<number | null>(null);
  const [outOfQuestions, setOutOfQuestions] = useState(false);
  const [sinking, setSinking] = useState<{ text: string; rect: DOMRect; key: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const inputRef = useRef<AnswerInputHandle>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const reducedMotion = useReducedMotionPref();

  const correctCount = log.filter((l) => l.correct).length;
  const depth = Math.min(correctCount * STUDY_METRES_PER_CORRECT, MAX_DEPTH);

  const loadNext = useCallback(
    async (exclude: string[]) => {
      setPhase("loading");
      setError(null);
      try {
        const res = await nextStudyQuestion(filters, exclude);
        setPoolSize(res.poolSize);
        if (!res.question) {
          setOutOfQuestions(true);
          setPhase("done");
          return;
        }
        setQuestion(res.question);
        setResult(null);
        inputRef.current?.clear();
        setPhase("asking");
      } catch {
        setError("Couldn't load the next question. Check your connection and try again.");
        setPhase("feedback");
      }
    },
    [filters],
  );

  useEffect(() => {
    void loadNext([]);
  }, [loadNext]);

  const handleResult = (r: StudyCheckResult, text: string, rect: DOMRect | null) => {
    if (!question) return;
    setResult(r);
    setLog((l) => [...l, { subtopic: r.subtopic, correct: r.correct }]);
    setAsked((a) => [...a, question.id]);
    if (r.correct && rect) setSinking({ text, rect, key: Date.now() });
    if (!r.correct) inputRef.current?.shake();
    if (r.correct) sfx.ping("schooler");
    else if (text.trim()) sfx.nope();
    else sfx.thud();
    setAnnouncement(
      r.correct
        ? `Correct${r.wasFuzzy ? `, accepted as ${r.canonical}` : ""}. Plus ${STUDY_METRES_PER_CORRECT} metres.`
        : `Not quite. The answer is ${r.canonical}.`,
    );
    setPhase("feedback");
  };

  const submit = async (text: string, rect: DOMRect | null, timedOut = false) => {
    if (phase !== "asking" || !question) return;
    setPhase("checking");
    if (!timedOut) sfx.bubbles();
    try {
      const r = await checkStudyAnswer(question.id, text, timedOut);
      handleResult(r, text, rect);
    } catch {
      setError("Couldn't check that answer. Try again.");
      setPhase("asking");
    }
  };

  const next = useCallback(() => {
    if (phase !== "feedback") return;
    setSinking(null);
    void loadNext(asked);
  }, [phase, asked, loadNext]);

  useEffect(() => {
    if (phase !== "feedback") return;
    nextRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, next]);

  const answered = log.length;
  const accuracy = answered ? Math.round((correctCount / answered) * 100) : 0;

  return (
    <DepthProvider depth={depth}>
      <Ocean labels={false} />
      <div className="sr-only" aria-live="polite">
        {announcement}
      </div>

      <header className="fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-3 sm:p-5">
        <DepthCounter />
        <div className="flex flex-col items-end gap-2">
          <div className="glass px-3 py-1.5 text-right font-display text-[16px] leading-tight text-drift">
            <span className="text-foam">{correctCount}</span>/{answered} correct
          </div>
          {phase !== "done" && (
            <button
              type="button"
              onClick={() => setPhase("done")}
              className="border border-line bg-abyss/60 px-3 py-1 font-display text-[16px] uppercase tracking-[0.15em] text-drift hover:text-foam"
            >
              End
            </button>
          )}
        </div>
      </header>

      <div className="hidden sm:block">
        <DepthGauge />
      </div>

      <main className="relative z-10 mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center px-4 pb-40 pt-36">
        {phase === "done" ? (
          <Summary
            log={log}
            accuracy={accuracy}
            depth={depth}
            outOfQuestions={outOfQuestions}
            emptyPool={poolSize === 0}
            wrongOnly={filters.wrongOnly}
            query={studyQuery(filters, timer)}
          />
        ) : question ? (
          <PromptCard
            cardKey={question.id}
            reducedMotion={reducedMotion}
            eyebrow={`${subtopicLabel(question.subtopic)} · ${question.level}`}
            text={question.question}
          >
            <AnimatePresence>
              {phase === "feedback" && result && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="mt-4 border-t border-line pt-3"
                >
                  {result.correct ? (
                    <p className="font-display text-[24px] uppercase tracking-[0.12em] text-tier-schooler">
                      ✓ Correct <span className="text-lumen">+{STUDY_METRES_PER_CORRECT} m</span>
                    </p>
                  ) : (
                    <p className="font-display text-[24px] uppercase tracking-[0.12em] text-coral">✗ Not quite</p>
                  )}
                  {(!result.correct || result.wasFuzzy) && (
                    <p className="mt-1 text-[14px] text-foam/90">
                      {result.correct ? "Accepted as " : "Answer: "}
                      <strong className="font-medium text-foam">{result.canonical}</strong>
                    </p>
                  )}
                  <p className="mt-2 text-[13px] leading-relaxed text-foam/75">{result.explanation}</p>
                  <p className="mt-1 text-[11px] uppercase tracking-[0.15em] text-drift">{subtopicLabel(result.subtopic)}</p>
                  <button
                    ref={nextRef}
                    type="button"
                    onClick={next}
                    className="mt-3 w-full border-2 border-lumen/70 bg-lumen/10 py-2 font-display text-[22px] uppercase tracking-[0.2em] text-lumen hover:bg-lumen/20"
                  >
                    Next ▼
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </PromptCard>
        ) : (
          <p className="font-display text-[22px] uppercase tracking-[0.2em] text-drift">Finding a question…</p>
        )}
        {error && (
          <p className="mt-3 text-[13px] text-coral" role="alert">
            {error}{" "}
            <button type="button" className="underline" onClick={() => void loadNext(asked)}>
              Retry
            </button>
          </p>
        )}
      </main>

      {phase !== "done" && (
        <AnswerInput
          ref={inputRef}
          reducedMotion={reducedMotion}
          disabled={phase !== "asking"}
          onSubmit={(text, rect) => void submit(text, rect)}
          top={
            timer > 0 && phase === "asking" && question ? (
              <TimerBar key={question.id} seconds={timer} running onExpire={() => void submit("", null, true)} />
            ) : undefined
          }
        />
      )}

      {sinking && (
        <SinkingWord
          key={sinking.key}
          text={sinking.text}
          from={sinking.rect}
          reducedMotion={reducedMotion}
          onDone={() => setSinking(null)}
        />
      )}
    </DepthProvider>
  );
}

function Summary({
  log,
  accuracy,
  depth,
  outOfQuestions,
  emptyPool,
  wrongOnly,
  query,
}: {
  log: LogEntry[];
  accuracy: number;
  depth: number;
  outOfQuestions: boolean;
  emptyPool: boolean;
  wrongOnly: boolean;
  query: string;
}) {
  const bySub = new Map<string, { n: number; correct: number }>();
  for (const l of log) {
    const s = bySub.get(l.subtopic) ?? { n: 0, correct: 0 };
    s.n++;
    if (l.correct) s.correct++;
    bySub.set(l.subtopic, s);
  }
  const weakest = [...bySub]
    .filter(([, s]) => s.correct < s.n)
    .sort((a, b) => a[1].correct / a[1].n - b[1].correct / b[1].n || b[1].n - a[1].n)
    .slice(0, 3);

  const title = emptyPool
    ? wrongOnly
      ? "Nothing to retry"
      : "No questions here"
    : outOfQuestions
      ? "You've done them all"
      : "Session complete";

  return (
    <motion.section
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="glass w-full p-5"
    >
      <h1 className="font-display text-[36px] uppercase leading-none tracking-[0.06em] text-foam glow-text">{title}</h1>
      {emptyPool ? (
        <p className="mt-3 text-[14px] text-foam/80">
          {wrongOnly
            ? "You haven't got any questions in these filters wrong (or you haven't tried them yet). Nice."
            : "No questions match these filters yet."}
        </p>
      ) : (
        <>
          {outOfQuestions && (
            <p className="mt-2 text-[13px] text-foam/75">You answered every question that matches these filters.</p>
          )}
          <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
            <Stat label="Answered" value={String(log.length)} />
            <Stat label="Accuracy" value={log.length ? `${accuracy}%` : "–"} />
            <Stat label="Depth" value={formatDepth(depth)} />
          </dl>
          {weakest.length > 0 && (
            <div className="mt-4">
              <p className="label-caps text-[12px]">Work on these</p>
              <ul className="mt-2 space-y-1.5">
                {weakest.map(([code, s]) => (
                  <li key={code} className="flex justify-between gap-3 text-[13px]">
                    <Link href={`/study/play?themes=${code[0]}&sub=${code}&level=HL`} className="text-foam underline-offset-4 hover:underline">
                      {subtopicLabel(code)}
                    </Link>
                    <span className="shrink-0 text-drift tabular-nums">
                      {s.correct}/{s.n}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
      <div className="mt-5 grid gap-2 sm:grid-cols-3">
        <a
          href={`/study/play?${query}`}
          className="border-2 border-coral bg-coral/20 py-2 text-center font-display text-[20px] uppercase tracking-[0.15em] text-coral hover:bg-coral/30"
        >
          Dive again
        </a>
        <Link
          href="/study"
          className="border-2 border-line py-2 text-center font-display text-[20px] uppercase tracking-[0.15em] text-drift hover:text-foam"
        >
          Filters
        </Link>
        <Link
          href="/study/progress"
          className="border-2 border-line py-2 text-center font-display text-[20px] uppercase tracking-[0.15em] text-drift hover:text-foam"
        >
          Progress
        </Link>
      </div>
    </motion.section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-line bg-abyss/50 px-2 py-2">
      <dt className="label-caps text-[11px]">{label}</dt>
      <dd className="mt-1 font-display text-[24px] tabular-nums text-lumen">{value}</dd>
    </div>
  );
}
