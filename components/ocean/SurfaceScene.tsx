import type { CSSProperties } from "react";
import { CAMERA_ANCHOR } from "@/lib/depth";
import { ShipWithBanner } from "./ShipBanner";

export const BANNER_TEXT = "made by a guy who is getting into Princeton";

const WATERLINE = `${CAMERA_ANCHOR * 100}%`;

function Cloud({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 200 70" className={className} style={style} aria-hidden="true">
      <path
        d="M20 58 C 4 58, 2 40, 18 38 C 16 22, 38 16, 50 28 C 56 10, 88 6, 98 26 C 108 14, 134 18, 136 34 C 156 28, 178 38, 172 54 C 184 56, 182 62, 172 62 L 26 62 C 20 62, 18 60, 20 58 Z"
        fill="#cfe3f5"
        fillOpacity="0.18"
      />
      <path d="M30 50 C 60 46, 120 48, 168 52" stroke="#e8f1ff" strokeOpacity="0.12" strokeWidth="3" fill="none" />
    </svg>
  );
}

function Bird({ style }: { style: CSSProperties }) {
  return (
    <div className="surface-bird absolute" style={style} aria-hidden="true">
      <svg viewBox="0 0 30 14" className="surface-flap w-6 overflow-visible">
        <path d="M1 8 Q 8 1, 15 8 Q 22 1, 29 8" stroke="#0b1b30" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function Lighthouse() {
  return (
    <div
      className="absolute right-[4%] w-[54px] sm:right-[7%] sm:w-[76px]"
      style={{ bottom: `calc(100% - ${WATERLINE} - 6px)` }}
      aria-hidden="true"
    >
      <div className="surface-beam pointer-events-none absolute left-1/2 top-[9%] h-[3px] w-0">
        <div
          className="absolute right-0 top-1/2 h-[70px] w-[46vw] -translate-y-1/2"
          style={{
            clipPath: "polygon(100% 45%, 0 0, 0 100%, 100% 55%)",
            background: "linear-gradient(to left, rgb(255 240 190 / 0.45), rgb(255 240 190 / 0))",
          }}
        />
      </div>
      <svg viewBox="0 0 80 170" className="relative w-full overflow-visible">
        <circle cx="40" cy="18" r="16" fill="#fff0be" fillOpacity="0.25" className="surface-lamp" />
        <path d="M30 12 L 40 2 L 50 12 Z" fill="#c23b3b" />
        <rect x="31" y="12" width="18" height="14" fill="#fff6c8" stroke="#0b1b30" strokeWidth="1.5" />
        <path d="M27 26 H 53" stroke="#0b1b30" strokeWidth="3" />
        <path d="M30 28 L 50 28 L 56 140 L 24 140 Z" fill="#e8f1ff" stroke="#0b1b30" strokeWidth="1.5" />
        <path d="M31 50 L 49 50 L 50.6 70 L 29.4 70 Z M28.4 90 L 51.6 90 L 52.9 112 L 27.1 112 Z" fill="#c23b3b" />
        <rect x="37" y="118" width="6" height="12" fill="#0b1b30" />
        <path d="M4 168 C 6 150, 18 140, 30 140 H 52 C 64 140, 76 150, 78 168 Z" fill="#14253f" stroke="#0b1b30" strokeWidth="1.5" />
      </svg>
    </div>
  );
}

export function SurfaceScene() {
  return (
    <div className="surface-scene pointer-events-none fixed inset-0 z-[1] overflow-hidden" aria-hidden="true">
      <Cloud className="surface-cloud absolute w-[220px] sm:w-[320px]" style={{ top: "6%", ["--cloud-dur" as string]: "95s", ["--cloud-delay" as string]: "-20s" }} />
      <Cloud className="surface-cloud absolute w-[160px] sm:w-[240px]" style={{ top: "15%", ["--cloud-dur" as string]: "130s", ["--cloud-delay" as string]: "-80s" }} />
      <Cloud className="surface-cloud absolute w-[120px] sm:w-[180px]" style={{ top: "24%", ["--cloud-dur" as string]: "75s", ["--cloud-delay" as string]: "-50s", opacity: 0.7 }} />

      <Bird style={{ top: "13%", ["--bird-dur" as string]: "38s", ["--bird-delay" as string]: "-4s" }} />
      <Bird style={{ top: "16%", ["--bird-dur" as string]: "38s", ["--bird-delay" as string]: "-5.2s", transform: "scale(0.8)" }} />
      <Bird style={{ top: "21%", ["--bird-dur" as string]: "52s", ["--bird-delay" as string]: "-30s", transform: "scale(0.7)" }} />

      <Lighthouse />
      <ShipWithBanner text={BANNER_TEXT} waterline={WATERLINE} />
    </div>
  );
}
