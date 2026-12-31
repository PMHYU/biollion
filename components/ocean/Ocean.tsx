"use client";

import { AnimatePresence, motion, useTransform } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CAMERA_ANCHOR, depthToScreens, smoothstep } from "@/lib/depth";
import { CreatureSvg } from "@/components/creatures/CreatureSvg";
import { CREATURE_BY_ID } from "@/lib/creatures";
import { AMBIENT_CREATURES, DEPTH_LABELS } from "./AmbientCreatures";
import { DepthProvider, useDepth } from "./DepthProvider";
import { OceanCanvas, type OceanStats } from "./OceanCanvas";

const RAYS = [
  { x: 4, w: 14, skew: 14, dur: 23 },
  { x: 20, w: 9, skew: -8, dur: 31 },
  { x: 37, w: 16, skew: 10, dur: 27 },
  { x: 55, w: 10, skew: -12, dur: 35 },
  { x: 70, w: 15, skew: 9, dur: 29 },
  { x: 86, w: 10, skew: -10, dur: 25 },
];

interface OceanProps {
  depth?: number;
  density?: number;
  scanlines?: boolean;
  labels?: boolean;
  specimens?: string[];
  onStats?: (s: OceanStats) => void;
}

export function Ocean({ depth, ...rest }: OceanProps) {
  if (depth !== undefined) {
    return (
      <DepthProvider depth={depth}>
        <OceanScene {...rest} />
      </DepthProvider>
    );
  }
  return <OceanScene {...rest} />;
}

function useViewportHeight(ref: React.RefObject<HTMLElement | null>) {
  const [vh, setVh] = useState(800);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setVh(el.clientHeight || window.innerHeight));
    ro.observe(el);
    setVh(el.clientHeight || window.innerHeight);
    return () => ro.disconnect();
  }, [ref]);
  return vh;
}

function OceanScene({ density = 1, scanlines = true, labels = true, specimens = [], onStats }: Omit<OceanProps, "depth">) {
  const { depth, reducedMotion, fadeKey } = useDepth();
  const rootRef = useRef<HTMLDivElement>(null);
  const vh = useViewportHeight(rootRef);

  const worldY = useTransform(depth, (d) => -depthToScreens(d) * vh);
  const vignette = useTransform(depth, (d) => 0.2 + 0.6 * smoothstep(0, 3000, d));
  const anchorPx = vh * CAMERA_ANCHOR;
  const raysY = useTransform(depth, (d) => Math.max(-20, anchorPx - depthToScreens(d) * vh));
  const raysOpacity = useTransform(depth, (d) => 1 - smoothstep(30, 750, d));
  const hadalGlow = useTransform(depth, (d) => smoothstep(5600, 6800, d));
  const placeY = (m: number) => anchorPx + depthToScreens(m) * vh;

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 overflow-hidden bg-abyss"
      aria-hidden="true"
      data-reduced-motion={reducedMotion ? "true" : undefined}
    >
      <OceanCanvas depth={depth} reducedMotion={reducedMotion} density={density} onStats={onStats} />

      <motion.div className="pointer-events-none absolute inset-x-0 top-0" style={{ y: raysY, opacity: raysOpacity }}>
        {RAYS.map((r, i) => (
          <div
            key={i}
            className="ray"
            style={
              {
                left: `${r.x}%`,
                width: `${r.w}vw`,
                "--ray-skew": `${r.skew}deg`,
                "--ray-dur": `${r.dur}s`,
                animationDelay: `${-r.dur * 0.37 * i}s`,
              } as CSSProperties
            }
          />
        ))}
      </motion.div>
      <motion.div className="hadal-glow pointer-events-none absolute inset-0" style={{ opacity: hadalGlow }} />

      <motion.div className="absolute inset-x-0 top-0 will-change-transform" style={{ y: worldY }}>
        {labels &&
          DEPTH_LABELS.map((l) => (
            <div
              key={l.depth + l.text}
              className="absolute inset-x-0 flex items-center gap-3 px-4 sm:px-10"
              style={{
                top: placeY(l.depth),
                justifyContent: l.zone ? "flex-start" : l.side === "right" ? "flex-end" : "flex-start",
              }}
            >
              {l.zone ? (
                <>
                  <span className="font-display text-[13px] uppercase tracking-[0.3em] text-foam/70">{l.text}</span>
                  <span className="h-px flex-1 bg-gradient-to-r from-foam/25 to-transparent" />
                </>
              ) : (
                <span className="max-w-[16rem] text-[11px] leading-snug text-drift/80 sm:max-w-xs">{l.text}</span>
              )}
            </div>
          ))}

        {AMBIENT_CREATURES.map((c) => (
          <div
            key={c.id}
            className="absolute left-0 creature-drift"
            style={
              {
                top: placeY(c.depth) + (c.offsetY ?? 0),
                width: c.width,
                "--drift-dur": `${c.driftDur}s`,
                "--drift-delay": `${c.driftDelay}s`,
                "--drift-from": c.reverse ? "110vw" : `-${c.width + 40}px`,
                "--drift-to": c.reverse ? `-${c.width + 40}px` : "110vw",
              } as CSSProperties
            }
          >
            <div className="creature-bob">
              <div style={{ transform: c.reverse ? undefined : "scaleX(-1)" }}>{c.render()}</div>
            </div>
          </div>
        ))}

        {specimens.map((id, i) => {
          const info = CREATURE_BY_ID.get(id);
          if (!info) return null;
          const width = 70;
          const dur = 120 + i * 17;
          return (
            <div
              key={`specimen-${id}`}
              className="absolute left-0 creature-drift"
              style={
                {
                  top: placeY(info.depth) + 50,
                  width,
                  "--drift-dur": `${dur}s`,
                  "--drift-delay": `${-dur * 0.3}s`,
                  "--drift-from": "110vw",
                  "--drift-to": `-${width + 40}px`,
                } as CSSProperties
              }
            >
              <div className="creature-bob">
                <CreatureSvg id={id} />
              </div>
            </div>
          );
        })}
      </motion.div>

      <motion.div className="ocean-vignette pointer-events-none absolute inset-0" style={{ opacity: vignette }} />
      {scanlines && !reducedMotion && (
        <div className="ocean-scanlines pointer-events-none absolute inset-0 opacity-40" />
      )}

      <AnimatePresence>
        {reducedMotion && fadeKey > 0 && (
          <motion.div
            key={fadeKey}
            className="pointer-events-none absolute inset-0 bg-abyss"
            initial={{ opacity: 0.85 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
