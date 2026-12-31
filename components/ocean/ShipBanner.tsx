const BW = 500;
const BH = 30;
const SAMPLES = 26;
const FRAMES = 8;
const NOTCH = 18;
const WAVE_DUR = "1.8s";
const MID_Y = 24;
const TIE = { x: BW + 14, y: MID_Y };

function waveY(x: number, phase: number) {
  const free = 1 - x / BW;
  const amp = 1 + 7 * free * free;
  return MID_Y + amp * Math.sin(x / 42 + phase) + 2 * free * Math.sin(x / 17 + phase * 2);
}

const r1 = (n: number) => n.toFixed(1);
const xsFull = Array.from({ length: SAMPLES + 1 }, (_, i) => (i / SAMPLES) * BW);

function ribbonPath(phase: number): string {
  const top = xsFull.map((x) => `${r1(x)} ${r1(waveY(x, phase) - BH / 2)}`);
  const bot = xsFull.map((x) => `${r1(x)} ${r1(waveY(x, phase) + BH / 2)}`).reverse();
  return `M${top.join(" L")} L${bot.join(" L")} L${NOTCH} ${r1(waveY(0, phase))} Z`;
}

function midPath(phase: number): string {
  const xs = Array.from({ length: SAMPLES + 1 }, (_, i) => NOTCH + (i / SAMPLES) * (BW - NOTCH - 6));
  return `M${xs.map((x) => `${r1(x)} ${r1(waveY(x, phase) + 5)}`).join(" L")}`;
}

function ropePath(phase: number, sign: 1 | -1): string {
  const y = waveY(BW, phase) + (sign * BH) / 2;
  return `M${BW} ${r1(y)} L ${TIE.x} ${TIE.y}`;
}

const PHASES = Array.from({ length: FRAMES + 1 }, (_, i) => -(i / FRAMES) * Math.PI * 2);
const RIBBON = PHASES.map(ribbonPath);
const MID = PHASES.map(midPath);
const ROPE_TOP = PHASES.map((p) => ropePath(p, -1));
const ROPE_BOT = PHASES.map((p) => ropePath(p, 1));

function Wave({ values }: { values: string[] }) {
  return <animate attributeName="d" values={values.join(";")} dur={WAVE_DUR} repeatCount="indefinite" />;
}

function Banner({ text }: { text: string }) {
  return (
    <svg viewBox={`-4 -6 ${TIE.x + 4} 62`} className="w-[348px] overflow-visible sm:w-[476px]" aria-hidden="true">
      <defs>
        <linearGradient id="banner-folds" x1="0" y1="0" x2="1" y2="0">
          {Array.from({ length: 13 }, (_, i) => (
            <stop key={i} offset={i / 12} stopColor={i % 2 ? "#ead9b6" : "#fff8e8"} />
          ))}
        </linearGradient>
        <linearGradient id="banner-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.35" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#7a5a2a" stopOpacity="0.2" />
        </linearGradient>
        <path id="banner-mid" d={MID[0]}>
          <Wave values={MID} />
        </path>
      </defs>

      <path d={ROPE_TOP[0]} stroke="#0b1b30" strokeWidth="1.4" fill="none">
        <Wave values={ROPE_TOP} />
      </path>
      <path d={ROPE_BOT[0]} stroke="#0b1b30" strokeWidth="1.4" fill="none">
        <Wave values={ROPE_BOT} />
      </path>

      <path d={RIBBON[0]} fill="url(#banner-folds)" stroke="#0b1b30" strokeWidth="2" strokeLinejoin="round">
        <Wave values={RIBBON} />
      </path>
      <path d={RIBBON[0]} fill="url(#banner-shade)">
        <Wave values={RIBBON} />
      </path>
      <path d={RIBBON[0]} fill="none" stroke="#c23b3b" strokeWidth="1" strokeDasharray="3 3" opacity="0.5">
        <Wave values={RIBBON} />
      </path>

      <text fill="#c23b3b" fontSize="19" letterSpacing="1.6" style={{ fontFamily: "var(--font-vt323), monospace" }}>
        <textPath href="#banner-mid" startOffset="50%" textAnchor="middle">
          {text.toUpperCase()}
        </textPath>
      </text>
    </svg>
  );
}

function Ship() {
  return (
    <svg viewBox="0 0 100 84" className="w-[66px] overflow-visible sm:w-[84px]" aria-hidden="true">
      <path d="M16 54 L -26 30" stroke="#0b1b30" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M16 54 L -26 30" stroke="#8a5a2b" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M14 26 L -5 42" stroke="#0b1b30" strokeWidth="1.1" />
      <circle cx="-26" cy="30" r="2.6" fill="#ffb347" stroke="#0b1b30" strokeWidth="1.2" />
      {[0, 1, 2].map((i) => (
        <circle key={i} className="ship-smoke" cx="50" cy="22" r="5" fill="#cfd8e6" style={{ animationDelay: `${i * 0.9}s` }} />
      ))}
      <path d="M14 58 V 14" stroke="#0b1b30" strokeWidth="2" />
      <path d="M14 15 L 4 18 L 14 21 Z" fill="#ff5d8f" className="ship-pennant" />
      <path d="M80 58 V 26 M80 26 L 92 58 M80 26 L 66 44" stroke="#0b1b30" strokeWidth="1.3" />
      <path d="M44 28 H 56 L 57 44 H 43 Z" fill="#ffb347" stroke="#0b1b30" strokeWidth="1.4" />
      <path d="M43.5 33 H 56.5" stroke="#0b1b30" strokeWidth="3" />
      <rect x="28" y="42" width="40" height="14" fill="#e8f1ff" stroke="#0b1b30" strokeWidth="1.4" />
      <rect x="56" y="34" width="14" height="9" fill="#e8f1ff" stroke="#0b1b30" strokeWidth="1.4" />
      <rect x="59" y="36.5" width="8" height="3.5" fill="#9dfcff" />
      {[34, 42, 50].map((x) => (
        <circle key={x} cx={x} cy="49" r="2.2" fill="#9dfcff" stroke="#0b1b30" strokeWidth="1" />
      ))}
      <path d="M4 56 H 88 L 97 52 L 90 72 H 12 Z" fill="#c23b3b" stroke="#0b1b30" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M10 66 H 92" stroke="#0b1b30" strokeWidth="5" opacity="0.85" />
      <path d="M8 60 H 92" stroke="#fff6e0" strokeWidth="1.6" />
      <path d="M86 58 v5 m-2.5 -2 q2.5 3 5 0" stroke="#fff6e0" strokeWidth="1.1" fill="none" />
    </svg>
  );
}

export function ShipWithBanner({ text, waterline }: { text: string; waterline: string }) {
  return (
    <div className="surface-sail absolute left-0 flex items-end" style={{ bottom: `calc(100% - ${waterline} - 8px)` }} aria-hidden="true">
      <div className="surface-bob-y mb-[14px] mr-[17px] sm:mb-[16px] sm:mr-[22px]">
        <Banner text={text} />
      </div>
      <div className="surface-bob">
        <Ship />
      </div>
    </div>
  );
}
