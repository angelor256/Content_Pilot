import type { SceneKind } from "@/lib/types";

/**
 * Procedural placeholder "photography" for the prototype.
 * Pure SVG, no network, themed by each brand's palette. These stand in for real
 * brand assets / AI-generated images (Phases 3 and 5). Subjects stay centred and
 * below y≈40 so headlines can sit on top and the scene survives aspect crops.
 */
export interface ScenePalette {
  bg: string; // backdrop
  bg2: string; // large supporting shape
  fg: string; // main subject colour
  accent: string;
  ink: string;
  light: string;
}

interface SceneProps {
  p: ScenePalette;
  v: 0 | 1 | 2;
}

function Serum({ p, v }: SceneProps) {
  return (
    <g>
      {v === 2 && <circle cx="70" cy="56" r="11" fill={p.accent} opacity="0.9" />}
      <ellipse cx="50" cy="89" rx="29" ry="3.2" fill={p.ink} opacity="0.14" />
      <path d="M27 89V66a23 23 0 0 1 46 0v23Z" fill={p.bg2} />
      {v === 1 && (
        <g>
          <rect x="23" y="77" width="15" height="12" rx="1.6" fill={p.light} />
          <rect x="22" y="73" width="17" height="5" rx="1.6" fill={p.fg} />
        </g>
      )}
      {/* bottle */}
      <rect x="41" y="61" width="18" height="28" rx="2.4" fill={p.fg} />
      <rect x="41" y="61" width="5" height="28" rx="2" fill={p.light} opacity="0.18" />
      <rect x="44.5" y="70" width="11" height="12" rx="0.8" fill={p.light} />
      <rect x="46.2" y="73" width="7.6" height="1" fill={p.ink} opacity="0.55" />
      <rect x="46.2" y="75.6" width="5.2" height="0.8" fill={p.ink} opacity="0.35" />
      <rect x="46.2" y="78" width="6.4" height="0.8" fill={p.ink} opacity="0.35" />
      <rect x="46.5" y="55" width="7" height="7" fill={p.ink} opacity="0.85" />
      <path d="M45.5 55c0-6 9-6 9 0Z" fill={p.accent} />
      <rect x="44.6" y="53.4" width="10.8" height="2" rx="0.8" fill={p.ink} />
      {/* soft leaf shadow */}
      <path d="M72 89c-1-9 5-15 12-16-1 8-5 14-12 16Z" fill={p.fg} opacity="0.35" />
    </g>
  );
}

function Cup({ p, v }: SceneProps) {
  const coffee = "#4B2F22";
  const beans = [
    [20, 52, 20], [82, 46, -30], [14, 74, 50], [86, 80, 10], [30, 90, -20],
  ] as const;
  return (
    <g>
      <circle cx="50" cy="64" r="31" fill={p.bg2} />
      <circle cx="50" cy="64" r="26.5" fill={p.light} />
      <circle cx="50" cy="64" r="26.5" fill="none" stroke={p.ink} strokeOpacity="0.08" />
      <ellipse cx="51" cy="68" rx="20" ry="3" fill={p.ink} opacity="0.1" />
      {/* handle */}
      <rect x="62" y="59" width="17" height="7" rx="3.5" fill={p.fg} />
      <circle cx="50" cy="63" r="17" fill={p.fg} />
      <circle cx="50" cy="63" r="13.6" fill={coffee} />
      {/* latte art */}
      <path d="M50 70c-8-5-9-9-6-11.5 2.2-1.6 5 0 6 2 1-2 3.8-3.6 6-2 3 2.5 2 6.5-6 11.5Z" fill={p.light} opacity="0.92" />
      {v === 1 && <rect x="22" y="86" width="56" height="2.4" rx="1.2" fill={p.accent} />}
      {beans.map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx="3.2" ry="2.1" transform={`rotate(${r} ${x} ${y})`} fill={v === 2 ? p.accent : coffee} />
      ))}
    </g>
  );
}

function Plates({ p, v }: SceneProps) {
  return (
    <g>
      <rect x="9" y="66" width="2.4" height="28" rx="1.2" fill={p.ink} opacity="0.45" />
      <rect x="88" y="62" width="2.4" height="32" rx="1.2" fill={p.ink} opacity="0.45" />
      <circle cx="50" cy="64" r="32" fill={p.bg2} />
      <circle cx="50" cy="64" r="27" fill={p.light} />
      <circle cx="50" cy="64" r="21" fill="none" stroke={p.ink} strokeOpacity="0.08" />
      {/* beans & rice mound */}
      <ellipse cx="42" cy="66" rx="13" ry="9.5" fill="#5A3B2E" />
      {[[37, 63], [43, 61], [47, 67], [39, 70], [34, 67], [45, 72]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="2.4" ry="1.5" fill="#7A5543" transform={`rotate(${i * 30} ${x} ${y})`} />
      ))}
      {/* egg */}
      <path d="M56 58c6-5 17-2 16 6s-9 9-14 7-8-8-2-13Z" fill="#FFFEFA" stroke={p.ink} strokeOpacity="0.1" />
      <circle cx="63.5" cy="63" r="4.2" fill={"#E8B93E"} />
      {/* plantain */}
      {[0, 1, 2].map((i) => (
        <ellipse key={i} cx={53 + i * 6} cy={78 - i * 1.4} rx="3.3" ry="4.6" transform={`rotate(${28 - i * 6} ${53 + i * 6} ${78 - i * 1.4})`} fill="#E6B74A" />
      ))}
      <path d="M40 54c-2-5 2-9 7-9-0.5 5-3 8-7 9Z" fill={p.fg} />
      {v === 2 && <circle cx="30" cy="56" r="3.4" fill={p.accent} />}
    </g>
  );
}

function Kettlebell({ p, v }: SceneProps) {
  return (
    <g>
      <circle cx="50" cy="66" r="31" fill={p.bg2} />
      <rect x="8" y="88" width="84" height="2.4" rx="1.2" fill={p.ink} opacity="0.2" />
      {v === 1 ? (
        <g>
          <rect x="22" y="64" width="56" height="5" rx="2.5" fill={p.fg} />
          <rect x="16" y="52" width="9" height="30" rx="2.5" fill={p.fg} />
          <rect x="75" y="52" width="9" height="30" rx="2.5" fill={p.fg} />
          <rect x="10" y="57" width="6" height="20" rx="2" fill={p.accent} />
          <rect x="84" y="57" width="6" height="20" rx="2" fill={p.accent} />
        </g>
      ) : (
        <g>
          <ellipse cx="50" cy="90" rx="22" ry="2.6" fill={p.ink} opacity="0.16" />
          <path d="M37.5 62C36 40 64 40 62.5 62" fill="none" stroke={p.fg} strokeWidth="6.5" strokeLinecap="round" />
          <circle cx="50" cy="73" r="18" fill={p.fg} />
          <circle cx="43.5" cy="66.5" r="4" fill={p.light} opacity="0.2" />
          <circle cx="50" cy="75" r="7.5" fill={p.accent} />
          <text x="50" y="78.2" textAnchor="middle" fontSize="8.5" fontWeight="800" fill={p.ink} fontFamily="Inter Variable, sans-serif">16</text>
          {v === 2 && <circle cx="79" cy="82" r="7" fill={p.accent} />}
        </g>
      )}
    </g>
  );
}

function Botanical({ p, v }: SceneProps) {
  const stems: Array<[number, number, number, string]> = [
    [34, 60, -14, p.fg],
    [50, 50, 0, p.accent],
    [66, 58, 16, p.fg],
  ];
  return (
    <g>
      <circle cx={v === 1 ? 32 : 68} cy="58" r="15" fill={p.bg2} />
      <ellipse cx="50" cy="90" rx="28" ry="2.8" fill={p.ink} opacity="0.12" />
      {stems.map(([x, top, rot, color], i) => (
        <g key={i} transform={`rotate(${rot} ${x} 90)`}>
          <path d={`M${x} 90V${top + 6}`} stroke={p.ink} strokeOpacity="0.5" strokeWidth="0.9" />
          <ellipse cx={x} cy={top} rx="6" ry="12" fill={color} />
          <ellipse cx={x - 7} cy={top + 18} rx="4.6" ry="9" transform={`rotate(-38 ${x - 7} ${top + 18})`} fill={color} opacity="0.85" />
          <ellipse cx={x + 7} cy={top + 22} rx="4.6" ry="9" transform={`rotate(38 ${x + 7} ${top + 22})`} fill={color} opacity="0.7" />
        </g>
      ))}
      {v === 2 && <circle cx="50" cy="48" r="3" fill={p.light} />}
    </g>
  );
}

const SCENES: Record<SceneKind, (props: SceneProps) => React.ReactElement> = {
  serum: Serum,
  cup: Cup,
  plates: Plates,
  kettlebell: Kettlebell,
  botanical: Botanical,
};

export function Scene({ kind, palette, variant = 0, className }: { kind: SceneKind; palette: ScenePalette; variant?: 0 | 1 | 2; className?: string }) {
  const Comp = SCENES[kind];
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="100" height="100" fill={palette.bg} />
      <Comp p={palette} v={variant} />
    </svg>
  );
}
