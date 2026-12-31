"use client";

import { useEffect, useRef } from "react";
import { formatDepth, zoneAt } from "@/lib/depth";
import { useDepth } from "./ocean/DepthProvider";

const DIGITS = 4;

function digitPosition(v: number, i: number): number {
  const p = 10 ** i;
  const base = Math.floor(v / p) % 10;
  if (i === 0) return (v % 10 + 10) % 10;
  const carry = Math.min(1, Math.max(0, (v % p) - (p - 1)));
  return base + carry;
}

interface Props {
  className?: string;
  showZone?: boolean;
}

export function DepthCounter({ className = "", showZone = true }: Props) {
  const { depth, target } = useDepth();
  const strips = useRef<(HTMLSpanElement | null)[]>([]);
  const cells = useRef<(HTMLSpanElement | null)[]>([]);
  const comma = useRef<HTMLSpanElement>(null);
  const zone = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const render = (raw: number) => {
      const v = Math.max(0, raw);
      for (let i = 0; i < DIGITS; i++) {
        const strip = strips.current[i];
        const cell = cells.current[i];
        if (!strip || !cell) continue;
        strip.style.transform = `translateY(${-digitPosition(v, i)}em)`;
        cell.style.opacity = i > 0 && v < 10 ** i - 0.5 ? "0.22" : "1";
      }
      if (comma.current) comma.current.style.opacity = v < 999.5 ? "0.22" : "1";
      if (zone.current) {
        const name = zoneAt(v).name;
        if (zone.current.textContent !== name) zone.current.textContent = name;
      }
    };
    render(depth.get());
    return depth.on("change", render);
  }, [depth]);

  const digitCell = (i: number) => (
    <span
      key={i}
      ref={(el) => {
        cells.current[i] = el;
      }}
      className="relative inline-block h-[1em] w-[0.5em] overflow-hidden transition-opacity duration-300"
    >
      <span
        ref={(el) => {
          strips.current[i] = el;
        }}
        className="absolute inset-x-0 top-0 flex flex-col will-change-transform"
      >
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n, k) => (
          <span key={k} className="block h-[1em] text-center leading-[1em]">
            {n}
          </span>
        ))}
      </span>
    </span>
  );

  return (
    <div className={`glass inline-flex flex-col gap-1 px-4 pb-2 pt-2.5 ${className}`}>
      <span className="label-caps text-[11px]">Depth</span>
      <span aria-hidden="true" className="flex items-baseline font-display leading-none text-lumen glow-text">
        <span className="flex text-[44px] tabular-nums sm:text-[56px]">
          {digitCell(3)}
          <span ref={comma} className="inline-block w-[0.3em] transition-opacity duration-300">
            ,
          </span>
          {digitCell(2)}
          {digitCell(1)}
          {digitCell(0)}
        </span>
        <span className="ml-1.5 text-[26px] text-lumen/80 sm:text-[30px]">m</span>
      </span>
      {showZone && <span ref={zone} className="label-caps text-[12px] tracking-[0.25em] text-foam/80" />}
      <span className="sr-only" aria-live="polite">
        Depth {formatDepth(target)}, {zoneAt(target).name} zone
      </span>
    </div>
  );
}
