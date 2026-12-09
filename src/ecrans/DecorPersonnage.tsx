import type { ReactNode } from "react";

const bleu = "#4a6fd4";
const soleil = "#f4a93c";
const vert = "#3e9e6b";
const rouge = "#d0574b";

function Oeil({
  x,
  y,
  rayon = 4,
}: {
  x: number;
  y: number;
  rayon?: number;
}) {
  return (
    <>
      <circle
        cx={x}
        cy={y}
        r={rayon}
        fill="white"
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle cx={x} cy={y} r="1.6" fill="currentColor" />
    </>
  );
}

const decorations: Record<string, ReactNode> = {
  a: (
    <>
      <ellipse cx="42" cy="26" rx="6" ry="15" fill={soleil} transform="rotate(-18 42 26)" />
      <ellipse cx="66" cy="24" rx="6" ry="15" fill={soleil} transform="rotate(12 66 24)" />
      <Oeil x={48} y={62} />
    </>
  ),
  i: (
    <>
      <circle cx="52" cy="24" r="5" fill={bleu} />
      <circle cx="68" cy="24" r="5" fill={bleu} />
      <path d="M40 42h13M40 48h13" stroke="currentColor" strokeWidth="2" opacity=".45" strokeLinecap="round" />
      <path d="M78 84q12 4 8-12" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  ),
  o: (
    <>
      <Oeil x={50} y={42} rayon={5} />
      <Oeil x={70} y={42} rayon={5} />
    </>
  ),
  r: (
    <>
      <path d="M78 56q10-6 14 2" stroke={bleu} strokeWidth="4" fill="none" strokeLinecap="round" />
      <circle cx="90" cy="72" r="5" fill={bleu} />
      <circle cx="84" cy="90" r="4" fill={bleu} opacity=".7" />
      <circle cx="96" cy="97" r="3" fill={bleu} opacity=".5" />
    </>
  ),
  s: (
    <>
      <Oeil x={66} y={48} />
      <path d="M80 52l12-4m0 0l-6-3m6 3l-5 4" stroke={rouge} strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </>
  ),
  f: (
    <>
      <circle cx="82" cy="40" r="8" fill={bleu} opacity=".25" />
      <circle cx="95" cy="26" r="6" fill={bleu} opacity=".2" />
      <circle cx="88" cy="55" r="5" fill={bleu} opacity=".3" />
    </>
  ),
  l: (
    <>
      <ellipse cx="52" cy="18" rx="4" ry="9" fill={soleil} />
      <ellipse cx="68" cy="18" rx="4" ry="9" fill={soleil} />
      <Oeil x={68} y={34} />
      <rect x="44" y="70" width="32" height="12" rx="4" fill={vert} opacity=".7" />
    </>
  ),
  v: (
    <>
      <circle cx="42" cy="92" r="9" fill="currentColor" />
      <circle cx="42" cy="92" r="3.5" fill="white" />
      <circle cx="78" cy="92" r="9" fill="currentColor" />
      <circle cx="78" cy="92" r="3.5" fill="white" />
      <Oeil x={60} y={54} />
    </>
  ),
  c: (
    <>
      <polygon points="74,52 83,55 74,61" fill="white" stroke="currentColor" strokeWidth="1.5" />
      <polygon points="76,74 85,72 79,82" fill="white" stroke="currentColor" strokeWidth="1.5" />
      <Oeil x={56} y={44} />
    </>
  ),
  k: (
    <>
      <ellipse cx="44" cy="20" rx="4" ry="9" fill={soleil} />
      <Oeil x={46} y={38} />
      <circle cx="76" cy="84" r="8" fill={soleil} opacity=".5" />
    </>
  ),
  x: (
    <>
      <rect x="18" y="42" width="14" height="6" rx="3" fill={rouge} />
      <rect x="18" y="56" width="14" height="6" rx="3" fill={soleil} />
      <rect x="18" y="70" width="14" height="6" rx="3" fill={vert} />
      <circle cx="96" cy="44" r="6" fill={bleu} />
      <path d="M96 50l-6 14" stroke={bleu} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  m: (
    <>
      <circle cx="88" cy="28" r="6" fill={soleil} />
      <path d="M82 28h-6M94 28h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <Oeil x={44} y={66} rayon={3.5} />
      <Oeil x={76} y={66} rayon={3.5} />
    </>
  ),
  u: (
    <>
      <circle cx="38" cy="34" r="7" fill={bleu} opacity=".25" />
      <circle cx="48" cy="20" r="5" fill={bleu} opacity=".2" />
      <circle cx="82" cy="32" r="7" fill={bleu} opacity=".25" />
      <Oeil x={60} y={72} />
    </>
  ),
  "é": (
    <>
      <path d="M22 36l9 4-9 4M98 36l-9 4 9 4" stroke={soleil} strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="74" cy="24" r="4" fill={soleil} />
    </>
  ),
  p: (
    <>
      <rect x="70" y="38" width="24" height="9" rx="4" fill={bleu} />
      <path d="M82 47v16" stroke={bleu} strokeWidth="4" strokeLinecap="round" />
      <Oeil x={48} y={62} />
    </>
  ),
  t: (
    <>
      <rect x="30" y="88" width="54" height="14" rx="6" fill={vert} opacity=".7" />
      <path d="M84 30l14-12" stroke={soleil} strokeWidth="5" strokeLinecap="round" />
      <circle cx="99" cy="16" r="5" fill={soleil} />
    </>
  ),
  n: (
    <>
      <path d="M28 52L60 24l32 28" stroke={rouge} strokeWidth="5" fill="none" strokeLinejoin="round" />
      <Oeil x={52} y={70} />
      <circle cx="74" cy="74" r="3" fill="currentColor" />
    </>
  ),
  d: (
    <>
      <path d="M74 24l7 8 7-8" stroke={vert} strokeWidth="4" fill="none" strokeLinecap="round" />
      <Oeil x={46} y={66} />
      <path d="M26 96q8-8 16 0" stroke={vert} strokeWidth="3" fill="none" />
    </>
  ),
  e: (
    <>
      <path d="M74 40q14-10 18 6t-16 14" stroke={soleil} strokeWidth="4" fill="none" strokeLinecap="round" />
      <circle cx="32" cy="44" r="3" fill="currentColor" />
    </>
  ),
  b: (
    <>
      <circle cx="46" cy="24" r="8" fill={rouge} opacity=".85" />
      <Oeil x={64} y={66} />
    </>
  ),
  g: (
    <>
      <Oeil x={48} y={58} />
      <Oeil x={70} y={58} />
      <path d="M26 78q-8 8 2 12M94 78q8 8-2 12" stroke={vert} strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  ),
  j: (
    <>
      <circle cx="72" cy="28" r="7" fill={soleil} />
      <circle cx="90" cy="46" r="5" fill={rouge} opacity=".8" />
    </>
  ),
  z: (
    <>
      <path d="M16 32l10 6-10 6M98 74l-10 6 10 6" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  ),
  h: (
    <>
      <Oeil x={44} y={42} />
      <Oeil x={64} y={42} />
      <path d="M50 56h12" stroke={soleil} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  y: (
    <>
      <path d="M60 18v14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <circle cx="60" cy="14" r="6" fill={bleu} />
    </>
  ),
  w: (
    <>
      <circle cx="40" cy="96" r="8" fill="currentColor" />
      <circle cx="80" cy="96" r="8" fill="currentColor" />
      <Oeil x={60} y={58} />
    </>
  ),
  q: (
    <>
      <path d="M80 74q14 6 10-16" stroke={soleil} strokeWidth="4" fill="none" strokeLinecap="round" />
      <Oeil x={48} y={58} />
    </>
  ),
};

export default function DecorPersonnage({ grapheme }: { grapheme: string }) {
  return decorations[grapheme] ?? null;
}

export function aDecorPersonnage(grapheme: string) {
  return grapheme in decorations;
}
