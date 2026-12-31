import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export const inputClass =
  "w-full border border-line bg-abyss px-2.5 py-1.5 text-[13px] text-foam outline-none focus:border-lumen/70 disabled:opacity-60";

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] uppercase tracking-[0.12em] text-drift">{label}</span>
      {children}
      {hint && <span className="mt-0.5 block text-[11px] text-drift/80">{hint}</span>}
    </label>
  );
}

type Tone = "primary" | "danger" | "quiet";
const tones: Record<Tone, string> = {
  primary: "border-lumen/70 bg-lumen/10 text-lumen hover:bg-lumen/20",
  danger: "border-coral/70 bg-coral/10 text-coral hover:bg-coral/20",
  quiet: "border-line text-foam/85 hover:border-drift/60 hover:text-foam",
};

export function Button({ tone = "quiet", className = "", ...props }: ComponentProps<"button"> & { tone?: Tone }) {
  return (
    <button
      {...props}
      className={`border px-3 py-1.5 text-[12.5px] font-medium transition-colors disabled:opacity-50 ${tones[tone]} ${className}`}
    />
  );
}

export function LinkButton({ tone = "quiet", className = "", ...props }: ComponentProps<typeof Link> & { tone?: Tone }) {
  return <Link {...props} className={`inline-block border px-3 py-1.5 text-[12.5px] font-medium ${tones[tone]} ${className}`} />;
}

export function Panel({ title, children, actions }: { title?: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="border border-line bg-shallow/60 p-4">
      {(title || actions) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="font-display text-[22px] uppercase tracking-[0.08em] text-foam">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Badge({ children, tone = "quiet" }: { children: ReactNode; tone?: "quiet" | "warn" | "ok" | "off" }) {
  const cls = {
    quiet: "border-line text-drift",
    warn: "border-tier-mrharts/60 text-tier-mrharts",
    ok: "border-tier-schooler/60 text-tier-schooler",
    off: "border-coral/60 text-coral",
  }[tone];
  return <span className={`inline-block border px-1.5 py-px text-[10.5px] uppercase tracking-[0.1em] ${cls}`}>{children}</span>;
}

export function Notice({ children, tone = "ok" }: { children: ReactNode; tone?: "ok" | "error" }) {
  return (
    <p role="status" className={`border px-3 py-2 text-[13px] ${tone === "ok" ? "border-tier-schooler/50 text-tier-schooler" : "border-coral/60 text-coral"}`}>
      {children}
    </p>
  );
}

export const thClass = "border-b border-line px-2 py-1.5 text-left text-[11px] font-medium uppercase tracking-[0.1em] text-drift";
export const tdClass = "border-b border-line/60 px-2 py-1.5 align-top text-[13px]";
