"use client";

import type { MotionValue } from "motion/react";
import { useEffect, useRef } from "react";
import { hexToRgb, rgbCss } from "@/lib/color";
import {
  CAMERA_ANCHOR,
  MAX_DEPTH,
  SKY_HORIZON,
  SKY_TOP,
  clamp01,
  depthColor,
  depthToScreens,
  lerp,
  screensToDepth,
  smoothstep,
} from "@/lib/depth";

export interface OceanStats {
  fps: number;
  particles: number;
  drawMs: number;
}

interface Props {
  depth: MotionValue<number>;
  reducedMotion: boolean;
  density?: number;
  onStats?: (s: OceanStats) => void;
}

function hash(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise1(x: number, seed = 0) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash(i + seed * 101), hash(i + 1 + seed * 101), u);
}

function makeSprite(size: number, paint: (ctx: CanvasRenderingContext2D, r: number) => void) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  paint(ctx, size / 2);
  return c;
}

function softDot(color: string) {
  return makeSprite(32, (ctx, r) => {
    const g = ctx.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, color);
    g.addColorStop(0.35, color.replace(/[\d.]+\)$/, "0.45)"));
    g.addColorStop(1, color.replace(/[\d.]+\)$/, "0)"));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, r * 2, r * 2);
  });
}

function bubbleSprite() {
  return makeSprite(32, (ctx, r) => {
    ctx.strokeStyle = "rgba(210,245,255,0.9)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(r, r, r - 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(210,245,255,0.18)";
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.beginPath();
    ctx.arc(r - r * 0.35, r - r * 0.35, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  });
}

interface Particle {
  x: number;
  y: number;
  layer: 0 | 1 | 2;
  seed: number;
  kindR: number;
  densR: number;
  phase: number;
  glow: boolean;
  freq: number;
  hue: 0 | 1;
}

const PARALLAX = [0.55, 1, 1.55] as const;
const SIZE = [0.65, 1, 1.6] as const;
const LAYER_ALPHA = [0.45, 0.75, 1] as const;

function densityAt(d: number) {
  if (d < 200) return lerp(0.5, 0.6, d / 200);
  if (d < 1000) return lerp(0.6, 0.85, smoothstep(200, 1000, d));
  if (d < 4000) return lerp(0.85, 1, smoothstep(1000, 2000, d)) - 0.45 * smoothstep(3200, 4400, d);
  if (d < 6000) return lerp(0.55, 0.4, smoothstep(4000, 6000, d));
  return 0.32;
}

const bubbleFraction = (d: number) => 1 - smoothstep(120, 900, d);

const speedAt = (d: number) => lerp(1, 0.22, smoothstep(0, 6500, d));

export function OceanCanvas({ depth, reducedMotion, density = 1, onStats }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onStatsRef = useRef(onStats);
  onStatsRef.current = onStats;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const snowSprite = softDot("rgba(225,232,240,1)");
    const glowSprites = [softDot("rgba(77,227,255,1)"), softDot("rgba(120,255,200,1)")];
    const bubble = bubbleSprite();
    const skyTop = hexToRgb(SKY_TOP);
    const skyHorizon = hexToRgb(SKY_HORIZON);

    let w = 0;
    let h = 0;
    const particles: Particle[] = [];

    const makeParticle = (): Particle => ({
      x: Math.random() * w,
      y: Math.random() * h,
      layer: (Math.random() < 0.4 ? 0 : Math.random() < 0.65 ? 1 : 2) as 0 | 1 | 2,
      seed: Math.random(),
      kindR: Math.random(),
      densR: Math.random(),
      phase: Math.random() * Math.PI * 2,
      glow: Math.random() < 0.09,
      freq: 0.35 + Math.random() * 0.9,
      hue: Math.random() < 0.7 ? 0 : 1,
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.round(
        Math.min(220, Math.max(70, 160 * ((w * h) / (1280 * 800)) ** 0.7)) * density,
      );
      while (particles.length < target) particles.push(makeParticle());
      particles.length = target;
    };

    let prevCam: number | null = null;

    const draw = (dt: number, t: number) => {
      const d = depth.get();
      const cam = depthToScreens(d);
      const anchorY = h * CAMERA_ANCHOR;
      const screenToDepth = (y: number) => screensToDepth(cam + (y - anchorY) / h);
      const depthToScreen = (dep: number) => anchorY + (depthToScreens(dep) - cam) * h;
      const surfaceY = depthToScreen(0);

      const camDeltaPx = prevCam === null ? 0 : (cam - prevCam) * h;
      prevCam = cam;
      const camVel = dt > 0 ? camDeltaPx / dt : 0;

      if (surfaceY > 0) {
        const g = ctx.createLinearGradient(0, surfaceY - anchorY, 0, surfaceY);
        g.addColorStop(0, rgbCss(skyTop));
        g.addColorStop(1, rgbCss(skyHorizon));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, Math.min(h, surfaceY));
      }

      const waterTop = Math.max(0, surfaceY);
      if (waterTop < h) {
        const g = ctx.createLinearGradient(0, waterTop, 0, h);
        const N = 10;
        for (let i = 0; i <= N; i++) {
          const y = waterTop + ((h - waterTop) * i) / N;
          g.addColorStop(i / N, rgbCss(depthColor(screenToDepth(y))));
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, waterTop, w, h - waterTop);
      }

      const hadal = smoothstep(5600, 6800, d);

      ctx.globalCompositeOperation = "lighter";


      if (surfaceY > -80 && surfaceY < h + 10) {
        const band = ctx.createLinearGradient(0, surfaceY, 0, surfaceY + 90);
        band.addColorStop(0, "rgba(190,250,255,0.22)");
        band.addColorStop(1, "rgba(190,250,255,0)");
        ctx.fillStyle = band;
        ctx.fillRect(0, surfaceY, w, 90);

        ctx.strokeStyle = "rgba(220,255,255,0.55)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let x = 0; x <= w + 8; x += 8) {
          const y = surfaceY + Math.sin(x * 0.018 + t * 1.3) * 2.2 + Math.sin(x * 0.041 - t * 0.9) * 1.2;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        for (let i = 0; i < 18; i++) {
          const gx = ((i * 97.3 + t * (8 + (i % 5) * 3)) % (w + 40)) - 20;
          const gy = surfaceY + 10 + ((i * 37) % 70);
          const a = 0.25 * (0.5 + 0.5 * Math.sin(t * 2 + i)) * (1 - (gy - surfaceY) / 90);
          if (a <= 0) continue;
          ctx.globalAlpha = a;
          ctx.drawImage(snowSprite, gx - 5, gy - 2, 10, 4);
        }
        ctx.globalAlpha = 1;
      }

      const bFrac = bubbleFraction(d);
      const dens = densityAt(d);
      const speed = speedAt(d);
      const glowAmt = smoothstep(900, 1500, d);
      const minY = surfaceY + 6;
      let drawn = 0;

      for (const p of particles) {
        const par = PARALLAX[p.layer];
        const size = SIZE[p.layer];
        const bubbleA = clamp01((bFrac - p.kindR) * 6);
        const vyB = -(28 + 46 * p.seed) * size * speed;
        const vyS = (5 + 11 * p.seed) * size * speed;
        const vy = bubbleA * vyB + (1 - bubbleA) * vyS;

        if (!reducedMotion) {
          p.y += vy * dt - camDeltaPx * par;
          p.x += Math.sin(t * (bubbleA > 0.5 ? 1.6 : 0.35) + p.phase) * (bubbleA > 0.5 ? 0.35 : 0.12) * size;
        }
        if (p.y < -30) {
          p.y += h + 60;
          p.x = Math.random() * w;
        } else if (p.y > h + 30) {
          p.y -= h + 60;
          p.x = Math.random() * w;
        }
        if (p.x < -10) p.x += w + 20;
        else if (p.x > w + 10) p.x -= w + 20;

        if (p.densR > dens || p.y < minY) continue;
        drawn++;

        const la = LAYER_ALPHA[p.layer];
        const streak = Math.min(46, Math.abs(camVel) * par * 0.035);

        if (bubbleA > 0.02) {
          const r = (1.6 + 2.6 * p.seed) * size;
          ctx.globalAlpha = 0.55 * la * bubbleA;
          ctx.drawImage(bubble, p.x - r, p.y - r - (streak > 2 ? streak * 0.3 : 0), r * 2, r * 2 + streak * 0.6);
        }
        if (bubbleA < 0.98) {
          const r = (0.9 + 1.6 * p.seed) * size;
          const snowA = (1 - bubbleA) * la * (0.35 + 0.35 * p.seed);
          if (p.glow && glowAmt > 0) {
            const blink = Math.max(0, Math.sin(t * p.freq + p.phase)) ** 14;
            if (blink > 0.01) {
              const gr = r * 7;
              ctx.globalAlpha = blink * glowAmt * la;
              ctx.drawImage(glowSprites[p.hue], p.x - gr, p.y - gr, gr * 2, gr * 2);
            }
          }
          ctx.globalAlpha = snowA;
          if (streak > 2) {
            ctx.drawImage(snowSprite, p.x - r, p.y - streak, r * 2, streak + r * 2);
          } else {
            ctx.drawImage(snowSprite, p.x - r * 1.6, p.y - r * 1.6, r * 3.2, r * 3.2);
          }
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";

      const wallStart = screenToDepth(h);
      if (wallStart > 5500) {
        const step = 14;
        const worldPx = (y: number) => (cam - CAMERA_ANCHOR) * h + y;
        for (const side of [0, 1] as const) {
          ctx.beginPath();
          const edgeX = side === 0 ? 0 : w;
          ctx.moveTo(edgeX, 0);
          for (let y = 0; y <= h + step; y += step) {
            const dep = screenToDepth(y);
            const a = smoothstep(5600, 6600, dep);
            const wp = worldPx(y);
            const width =
              a *
              (w * (0.05 + 0.09 * a) * (0.7 + 0.6 * noise1(wp / 160, side + 1)) +
                14 * noise1(wp / 31, side + 7));
            ctx.lineTo(side === 0 ? width : w - width, y);
          }
          ctx.lineTo(edgeX, h + step);
          ctx.closePath();
          ctx.fillStyle = "#010309";
          ctx.fill();
          ctx.strokeStyle = `rgba(80,140,255,${0.22 * hadal})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }

      const floorY = depthToScreen(MAX_DEPTH) + 26;
      if (floorY < h + 40) {
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w + 10; x += 10) {
          ctx.lineTo(x, floorY + 18 * noise1(x / 90, 3) + 6 * noise1(x / 23, 9) - 12);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        const g = ctx.createLinearGradient(0, floorY - 12, 0, h);
        g.addColorStop(0, "#0a1430");
        g.addColorStop(0.15, "#03060f");
        g.addColorStop(1, "#010205");
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = "rgba(90,150,255,0.35)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      return drawn;
    };

    let raf = 0;
    let last = performance.now();
    let frames = 0;
    let fpsT = last;
    let lastDrawn = 0;
    let drawTotal = 0;
    const start = last;
    const FRAME_MIN = 1000 / 62;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const elapsed = now - last;
      if (elapsed < FRAME_MIN) return;
      last = now;
      const t0 = performance.now();
      lastDrawn = draw(Math.min(0.05, elapsed / 1000), (now - start) / 1000);
      drawTotal += performance.now() - t0;
      frames++;
      if (now - fpsT >= 500) {
        onStatsRef.current?.({
          fps: Math.round((frames * 1000) / (now - fpsT)),
          particles: lastDrawn,
          drawMs: drawTotal / frames,
        });
        drawTotal = 0;
        frames = 0;
        fpsT = now;
      }
    };

    const startLoop = () => {
      cancelAnimationFrame(raf);
      last = performance.now();
      prevCam = null;
      raf = requestAnimationFrame(tick);
    };

    const ro = new ResizeObserver(() => {
      resize();
      if (reducedMotion) draw(0, 0);
    });
    ro.observe(canvas);
    resize();

    let unsubscribe: (() => void) | undefined;
    const onVisibility = () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else if (!reducedMotion) startLoop();
    };

    if (reducedMotion) {
      draw(0, 0);
      unsubscribe = depth.on("change", () => draw(0, 0));
      onStatsRef.current?.({ fps: 0, particles: 0, drawMs: 0 });
    } else {
      startLoop();
      document.addEventListener("visibilitychange", onVisibility);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      unsubscribe?.();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [depth, reducedMotion, density]);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />;
}
