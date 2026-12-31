"use client";

import { useActionState } from "react";
import { NICKNAME_MAX, NICKNAME_MIN } from "@/lib/nickname";
import { joinClass, type JoinState } from "./actions";

export function JoinForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<JoinState, FormData>(joinClass, {});

  return (
    <form action={action} className="mt-5 flex flex-col gap-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="nickname" className="label-caps block text-[13px]">
          Nickname
        </label>
        <input
          id="nickname"
          name="nickname"
          required
          minLength={NICKNAME_MIN}
          maxLength={NICKNAME_MAX}
          autoComplete="nickname"
          autoCapitalize="off"
          spellCheck={false}
          aria-invalid={state.field === "nickname" || undefined}
          className="mt-1.5 w-full border-2 border-line bg-abyss/80 px-3 py-2.5 font-display text-[24px] tracking-wide text-foam caret-coral outline-none focus:border-lumen/70 aria-[invalid]:border-coral"
          placeholder="krill_king"
        />
        <p className="mt-1 text-[11px] text-drift">
          {NICKNAME_MIN}–{NICKNAME_MAX} characters: letters, numbers, . - _
        </p>
      </div>
      <div>
        <label htmlFor="code" className="label-caps block text-[13px]">
          Class code
        </label>
        <input
          id="code"
          name="code"
          required
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={state.field === "code" || undefined}
          className="mt-1.5 w-full border-2 border-line bg-abyss/80 px-3 py-2.5 font-display text-[24px] uppercase tracking-[0.2em] text-foam caret-coral outline-none focus:border-lumen/70 aria-[invalid]:border-coral"
        />
      </div>

      <p className="min-h-5 text-[13px] text-coral" role="alert" aria-live="polite">
        {state.error}
      </p>

      <button
        type="submit"
        disabled={pending}
        className="border-2 border-coral bg-coral/20 py-3 font-display text-[24px] uppercase tracking-[0.2em] text-coral transition-colors hover:bg-coral/30 disabled:opacity-60"
      >
        {pending ? "Joining…" : "▼ Join ▼"}
      </button>
    </form>
  );
}
