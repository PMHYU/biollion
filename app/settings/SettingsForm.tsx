"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { isSoundOn, ping, setSoundOn } from "@/lib/sound";
import { readStoredPref, setMotionPref, type MotionPref } from "@/lib/use-reduced-motion-pref";
import { renameSelf, type RenameState } from "./actions";

const MOTION_OPTIONS: { id: MotionPref; label: string; hint: string }[] = [
  { id: "system", label: "Auto", hint: "Follow your device setting" },
  { id: "full", label: "Full", hint: "All animations" },
  { id: "reduce", label: "Reduced", hint: "Fades instead of dives, no particles" },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6 border-t border-line/70 pt-4">
      <h2 className="font-display text-[22px] uppercase tracking-[0.12em] text-foam">{title}</h2>
      {children}
    </section>
  );
}

const choice = (on: boolean) =>
  `flex-1 border px-3 py-2 text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-lumen ${
    on ? "border-lumen bg-lumen/15 text-lumen" : "border-line text-foam/80 hover:border-drift/70"
  }`;

export function SettingsForm({ nickname }: { nickname: string | null }) {
  const [sound, setSound] = useState(false);
  const [motion, setMotion] = useState<MotionPref>("system");
  useEffect(() => {
    setSound(isSoundOn());
    setMotion(readStoredPref());
  }, []);

  const [state, action, pending] = useActionState<RenameState, FormData>(renameSelf, {});

  return (
    <>
      <Section title="Sound">
        <p className="mt-1 text-[12.5px] text-drift">Sonar pings when you score, bubbles, and a low hum while you dive.</p>
        <div className="mt-2 flex gap-2" role="radiogroup" aria-label="Sound">
          {[false, true].map((on) => (
            <button
              key={String(on)}
              type="button"
              role="radio"
              aria-checked={sound === on}
              className={choice(sound === on)}
              onClick={() => {
                setSoundOn(on);
                setSound(on);
                if (on) ping("rare");
              }}
            >
              {on ? "On" : "Off"}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Motion">
        <div className="mt-2 flex gap-2" role="radiogroup" aria-label="Motion">
          {MOTION_OPTIONS.map((o) => (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={motion === o.id}
              className={choice(motion === o.id)}
              onClick={() => {
                setMotionPref(o.id);
                setMotion(o.id);
              }}
            >
              {o.label}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-[12px] text-drift">{MOTION_OPTIONS.find((o) => o.id === motion)?.hint}</p>
      </Section>

      <Section title="Nickname">
        {nickname ? (
          <form action={action} className="mt-2 grid gap-2">
            <div className="flex gap-2">
              <input
                name="nickname"
                defaultValue={nickname}
                maxLength={16}
                autoComplete="off"
                aria-label="Nickname"
                className="min-w-0 flex-1 border border-line bg-abyss/70 px-3 py-2 text-[15px] text-foam outline-none focus:border-lumen"
              />
              <button
                disabled={pending}
                className="border border-lumen/70 bg-lumen/10 px-4 text-[13px] text-lumen hover:bg-lumen/20 disabled:opacity-50"
              >
                {pending ? "Saving…" : "Save"}
              </button>
            </div>
            <p role="status" aria-live="polite" className={`text-[12.5px] ${state.error ? "text-coral" : "text-tier-schooler"}`}>
              {state.error ?? state.ok ?? ""}
            </p>
          </form>
        ) : (
          <p className="mt-2 text-[13px] text-foam/80">
            <Link href="/join?next=/settings" className="text-lumen underline-offset-4 hover:underline">
              Join your class
            </Link>{" "}
            to pick a nickname.
          </p>
        )}
      </Section>
    </>
  );
}
