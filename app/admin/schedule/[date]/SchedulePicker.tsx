"use client";

import { useMemo, useState, useTransition } from "react";
import { Button, inputClass } from "@/components/admin/ui";

interface PickPrompt {
  id: string;
  text: string;
  theme: string;
  subtopic: string;
  level: string;
  lastUsed: string | null;
}

interface Props {
  initial: string[];
  prompts: PickPrompt[];
  locked: boolean;
  save: (idsJson: string) => Promise<void>;
  clear?: () => Promise<void>;
}

const MAX = 7;

export function SchedulePicker({ initial, prompts, locked, save, clear }: Props) {
  const [picked, setPicked] = useState<string[]>(initial.filter((id) => prompts.some((p) => p.id === id)));
  const [q, setQ] = useState("");
  const [theme, setTheme] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const byId = useMemo(() => new Map(prompts.map((p) => [p.id, p])), [prompts]);

  const candidates = prompts.filter(
    (p) =>
      !picked.includes(p.id) &&
      (!theme || p.theme === theme) &&
      (!q || p.text.toLowerCase().includes(q.toLowerCase()) || p.subtopic.toLowerCase().includes(q.toLowerCase())),
  );
  const themes = new Set(picked.map((id) => byId.get(id)?.theme));

  const move = (i: number, d: -1 | 1) =>
    setPicked((list) => {
      const next = [...list];
      const j = i + d;
      if (j < 0 || j >= next.length) return list;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const run = (fn: () => Promise<void>) =>
    start(async () => {
      setError(null);
      try {
        await fn();
      } catch (e) {
        if ((e as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw e;
        setError((e as Error).message);
      }
    });

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div>
        <p className="mb-2 text-[12px] text-drift">
          {picked.length}/{MAX} picked · themes covered: {["A", "B", "C", "D"].filter((t) => themes.has(t)).join(" ") || "none"}
        </p>
        <ol className="space-y-1.5">
          {picked.map((id, i) => {
            const p = byId.get(id);
            return (
              <li key={id} className="flex items-center gap-2 border border-line bg-abyss/50 px-2 py-1.5 text-[13px]">
                <span className="w-4 text-drift">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-foam">{p?.text}</span>
                  <span className="text-[11px] text-drift">
                    {p?.subtopic} · {p?.level}
                  </span>
                </span>
                {!locked && (
                  <span className="flex shrink-0 gap-1">
                    <Button type="button" className="!px-1.5 !py-0.5" onClick={() => move(i, -1)} aria-label="Move up">
                      ↑
                    </Button>
                    <Button type="button" className="!px-1.5 !py-0.5" onClick={() => move(i, 1)} aria-label="Move down">
                      ↓
                    </Button>
                    <Button
                      type="button"
                      tone="danger"
                      className="!px-1.5 !py-0.5"
                      onClick={() => setPicked((l) => l.filter((x) => x !== id))}
                      aria-label="Remove"
                    >
                      ✕
                    </Button>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        {!locked && (
          <div className="mt-3 flex flex-wrap gap-2">
            <Button tone="primary" disabled={picked.length !== MAX || pending} onClick={() => run(() => save(JSON.stringify(picked)))}>
              {pending ? "Saving…" : "Save this day"}
            </Button>
            {clear && (
              <Button tone="danger" disabled={pending} onClick={() => run(clear)}>
                Clear (auto-pick instead)
              </Button>
            )}
          </div>
        )}
        {error && <p className="mt-2 text-[12.5px] text-coral">{error}</p>}
      </div>

      {!locked && (
        <div>
          <div className="mb-2 flex gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search prompts or subtopic…" className={inputClass} />
            <select value={theme} onChange={(e) => setTheme(e.target.value)} className={`${inputClass} !w-24`}>
              <option value="">All</option>
              {["A", "B", "C", "D"].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <ul className="max-h-[60vh] space-y-1 overflow-y-auto pr-1">
            {candidates.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  disabled={picked.length >= MAX}
                  onClick={() => setPicked((l) => [...l, p.id])}
                  className="flex w-full items-center gap-2 border border-line/60 px-2 py-1.5 text-left text-[12.5px] hover:border-lumen/60 disabled:opacity-40"
                >
                  <span className="text-lumen">+</span>
                  <span className="min-w-0 flex-1 truncate text-foam/90">{p.text}</span>
                  <span className="shrink-0 text-[11px] text-drift">
                    {p.subtopic}
                    {p.lastUsed && ` · used ${p.lastUsed}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
