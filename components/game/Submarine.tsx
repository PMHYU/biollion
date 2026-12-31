interface Props {
  color?: string;
  className?: string;
  lit?: boolean;
}

export function Submarine({ color = "#ffb347", className = "", lit = true }: Props) {
  const dark = "#0b1526";
  return (
    <svg viewBox="0 0 120 70" className={className} aria-hidden="true" style={{ filter: `drop-shadow(0 0 6px ${color}66)` }}>
      {lit && (
        <path d="M14 40 L -40 22 L -40 62 Z" fill="url(#sub-beam)" opacity="0.8" transform="translate(0 0)" />
      )}
      <defs>
        <linearGradient id="sub-beam" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#fff6c8" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff6c8" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M58 14 V 4 H 50" stroke={color} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M46 26 L 49 14 H 68 L 72 26 Z" fill={color} stroke={dark} strokeWidth="1.5" />
      <path
        d="M14 40 C 14 28, 28 24, 46 24 H 86 C 98 24, 104 32, 104 40 C 104 48, 98 56, 86 56 H 46 C 28 56, 14 52, 14 40 Z"
        fill={color}
        stroke={dark}
        strokeWidth="1.6"
      />
      <path d="M22 46 H 100" stroke={dark} strokeOpacity="0.35" strokeWidth="2" />
      {[34, 50, 66, 82].map((x) => (
        <circle key={x} cx={x} cy="51" r="1.1" fill={dark} fillOpacity="0.5" />
      ))}
      {[40, 58, 76].map((x) => (
        <g key={x}>
          <circle cx={x} cy="37" r="5.5" fill={dark} />
          <circle cx={x} cy="37" r="3.8" fill={lit ? "#9dfcff" : "#3d4f6e"} fillOpacity={lit ? 0.9 : 1} />
          <circle cx={x - 1.3} cy="35.7" r="1.1" fill="#ffffff" fillOpacity="0.8" />
        </g>
      ))}
      <circle cx="16" cy="40" r="3.2" fill={lit ? "#fff6c8" : "#3d4f6e"} />
      <path d="M100 32 L 110 26 L 108 38 Z M100 48 L 110 54 L 108 42 Z" fill={color} stroke={dark} strokeWidth="1.2" />
      <g className="sub-prop" style={{ transformOrigin: "112px 40px" }}>
        <ellipse cx="112" cy="40" rx="2.2" ry="9" fill={dark} fillOpacity="0.85" />
      </g>
    </svg>
  );
}
