"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { Theme } from "@/content/syllabus";
import { ALL_THEMES, studyQuery, type StudyFilters as Filters, type StudyTimer } from "@/lib/study";

interface Props {
  nickname: string;
  themes: { code: string; name: string }[];
  subtopics: { code: string; title: string; theme: string; hlOnly: boolean }[];
}

const chip = (active: boolean) =>
  `border-2 px-3 py-2 font-display text-[18px] uppercase tracking-[0.12em] transition-colors ${
    active ? "border-lumen bg-lumen/15 text-lumen" : "border-line bg-abyss/50 text-drift hover:border-drift/60 hover:text-foam"
  }`;

export function StudyFilters({ nickname, themes, subtopics }: Props) {
  const router = useRouter();
  const [picked, setPicked] = useState<Theme[]>(ALL_THEMES);
  const [subtopic, setSubtopic] = useState("");
  const [level, setLevel] = useState<"SL" | "HL">("HL");
  const [wrongOnly, setWrongOnly] = useState(false);
  const [timer, setTimer] = useState<StudyTimer>(0);

  const visibleSubtopics = useMemo(
    () => subtopics.filter((s) => picked.includes(s.theme as Theme) && (level === "HL" || !s.hlOnly)),
    [subtopics, picked, level],
  );

  const toggleTheme = (t: Theme) => {
    setPicked((cur) => {
      const next = cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t].sort();
      return next.length ? (next as Theme[]) : cur;
    });
    setSubtopic("");
  };

  const start = () => {
    const filters: Filters = {
      themes: picked,
      subtopic: subtopic || undefined,
      level,
      wrongOnly,
    };
    router.push(`/study/play?${studyQuery(filters, timer)}`);
  };

  return (
    <div className="glass p-5">
      <div className="flex items-center justify-between">
        <Link href="/" className="font-display text-[15px] uppercase tracking-[0.25em] text-drift hover:text-foam">
          ← Home
        </Link>
        <Link href="/study/progress" className="font-display text-[15px] uppercase tracking-[0.2em] text-lumen hover:underline">
          My progress →
        </Link>
      </div>
      <h1 className="mt-3 font-display text-[40px] uppercase leading-none tracking-[0.06em] text-foam glow-text">
        Study dive
      </h1>
      <p className="mt-2 text-[13px] leading-relaxed text-foam/80">
        Hi {nickname}. Every correct answer takes you 100 m deeper. Wrong answers show the right one with an explanation.
        No leaderboard here: just practice.
      </p>

      <fieldset className="mt-5">
        <legend className="label-caps text-[13px]">Themes</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {themes.map((t) => (
            <button
              key={t.code}
              type="button"
              aria-pressed={picked.includes(t.code as Theme)}
              onClick={() => toggleTheme(t.code as Theme)}
              className={`${chip(picked.includes(t.code as Theme))} text-left normal-case tracking-normal`}
            >
              <span className="uppercase tracking-[0.12em]">{t.code}</span>
              <span className="ml-2 font-body text-[12px]">{t.name}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="mt-4">
        <label htmlFor="subtopic" className="label-caps text-[13px]">
          Subtopic
        </label>
        <select
          id="subtopic"
          value={subtopic}
          onChange={(e) => setSubtopic(e.target.value)}
          className="mt-2 w-full border-2 border-line bg-abyss px-3 py-2.5 text-[14px] text-foam"
        >
          <option value="">All subtopics in the chosen themes</option>
          {visibleSubtopics.map((s) => (
            <option key={s.code} value={s.code}>
              {s.code} {s.title}
              {s.hlOnly ? " (HL)" : ""}
            </option>
          ))}
        </select>
      </div>

      <fieldset className="mt-4">
        <legend className="label-caps text-[13px]">Level</legend>
        <div className="mt-2 flex gap-2">
          <button type="button" aria-pressed={level === "SL"} onClick={() => setLevel("SL")} className={chip(level === "SL")}>
            SL only
          </button>
          <button type="button" aria-pressed={level === "HL"} onClick={() => setLevel("HL")} className={chip(level === "HL")}>
            SL + HL
          </button>
        </div>
      </fieldset>

      <fieldset className="mt-4">
        <legend className="label-caps text-[13px]">Timer</legend>
        <div className="mt-2 flex gap-2">
          <button type="button" aria-pressed={timer === 0} onClick={() => setTimer(0)} className={chip(timer === 0)}>
            Off
          </button>
          <button type="button" aria-pressed={timer === 40} onClick={() => setTimer(40)} className={chip(timer === 40)}>
            40 s
          </button>
        </div>
      </fieldset>

      <label className="mt-4 flex cursor-pointer items-center gap-3 text-[14px] text-foam/90">
        <input
          type="checkbox"
          checked={wrongOnly}
          onChange={(e) => setWrongOnly(e.target.checked)}
          className="h-5 w-5 accent-lumen"
        />
        Only questions I got wrong last time
      </label>

      <button
        type="button"
        onClick={start}
        className="mt-6 w-full border-2 border-coral bg-coral/20 py-3 font-display text-[26px] uppercase tracking-[0.2em] text-coral transition-colors hover:bg-coral/30"
      >
        ▼ Start diving ▼
      </button>
    </div>
  );
}
