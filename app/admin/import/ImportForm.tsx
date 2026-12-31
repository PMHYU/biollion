"use client";

import { useState, useTransition } from "react";
import { Badge, Button, inputClass, Notice } from "@/components/admin/ui";
import { confirmImport, previewImport, type PreviewResult } from "./actions";

export function ImportForm() {
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showSame, setShowSame] = useState(false);
  const [pending, start] = useTransition();

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setText(await file.text());
    setPreview(null);
    setDone(null);
  };

  const runPreview = () =>
    start(async () => {
      setError(null);
      setDone(null);
      try {
        setPreview(await previewImport(text));
      } catch (e) {
        setError((e as Error).message);
      }
    });

  const apply = () =>
    start(async () => {
      if (!preview) return;
      const r = await confirmImport(preview.payload);
      if (r.ok) {
        setDone(`Imported ${r.prompts} prompts and ${r.study} study questions.`);
        setPreview(null);
        setText("");
      } else setError(r.error);
    });

  const visible = preview?.lines.filter((l) => showSame || l.kind !== "same") ?? [];

  return (
    <div className="grid gap-3">
      <p className="text-[12.5px] text-drift">
        Paste or upload JSON (an export file, or a <code>content/*.json</code> file) or CSV. Study CSV columns:{" "}
        <code>id, question, subtopic, level, answer, aliases, exact_aliases, near_misses, explanation</code>. Prompt CSV (one
        row per answer): <code>prompt_id, prompt, subtopic, level, canonical, aliases, exact_aliases, prior, note, near_misses</code>.
        Separate list items inside a cell with <code>|</code>. Items with an existing id are updated.
      </p>
      <input
        type="file"
        accept=".json,.csv,application/json,text/csv"
        onChange={(e) => void onFile(e.target.files?.[0])}
        className="text-[12.5px] text-foam/85 file:mr-3 file:border file:border-line file:bg-shallow file:px-3 file:py-1.5 file:text-foam"
      />
      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setPreview(null);
        }}
        rows={8}
        placeholder="…or paste here"
        className={`${inputClass} font-mono text-[12px]`}
        aria-label="Import data"
      />
      <div className="flex gap-2">
        <Button tone="primary" onClick={runPreview} disabled={!text.trim() || pending}>
          {pending && !preview ? "Checking…" : "Preview changes"}
        </Button>
        {preview && preview.lines.length > 0 && (
          <Button tone="danger" onClick={apply} disabled={pending || preview.counts.new + preview.counts.changed === 0}>
            {pending ? "Importing…" : `Apply ${preview.counts.new + preview.counts.changed} changes`}
          </Button>
        )}
      </div>

      {done && <Notice>{done}</Notice>}
      {error && <Notice tone="error">{error}</Notice>}

      {preview && (
        <div className="grid gap-2">
          {preview.errors.length > 0 && (
            <div className="border border-coral/60 p-2 text-[12.5px] text-coral">
              <p className="font-medium">
                {preview.errors.length} invalid {preview.errors.length === 1 ? "item" : "items"} (skipped):
              </p>
              <ul className="mt-1 list-disc pl-5">
                {preview.errors.slice(0, 30).map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-[13px] text-foam">
            <Badge tone="ok">{preview.counts.new} new</Badge> <Badge tone="warn">{preview.counts.changed} changed</Badge>{" "}
            <Badge>{preview.counts.same} unchanged</Badge>{" "}
            <label className="ml-2 text-[12px] text-drift">
              <input type="checkbox" checked={showSame} onChange={(e) => setShowSame(e.target.checked)} /> show unchanged
            </label>
          </p>
          <ul className="max-h-[50vh] divide-y divide-line/60 overflow-y-auto border border-line">
            {visible.map((l) => (
              <li key={`${l.type}-${l.id}`} className="flex items-start gap-2 px-2 py-1.5 text-[12.5px]">
                <Badge tone={l.kind === "new" ? "ok" : l.kind === "changed" ? "warn" : "quiet"}>{l.kind}</Badge>
                <span className="text-drift">{l.type}</span>
                <span className="min-w-0 flex-1 text-foam">{l.label}</span>
                {l.details && <span className="shrink-0 text-drift">{l.details}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
