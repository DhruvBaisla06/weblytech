import type { DepartmentId } from "@/content/departments";

/**
 * Lightweight vector stand-ins for each department, used by the lite
 * studio, the WebGL fallback and service page heroes. No raster assets.
 */
export function DepartmentArt({ id, className = "", cover = false }: { id: DepartmentId; className?: string; cover?: boolean }) {
  const par = cover ? "xMidYMid slice" : "xMidYMid meet";
  if (id === "engineering") {
    return (
      <svg viewBox="0 0 320 200" preserveAspectRatio={par} className={className} aria-hidden>
        <defs>
          <radialGradient id="eg-glow" cx="50%" cy="20%" r="80%">
            <stop offset="0" stopColor="#2563eb" stopOpacity="0.45" />
            <stop offset="1" stopColor="#0a0f1e" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="320" height="200" fill="#0b1222" />
        <rect width="320" height="200" fill="url(#eg-glow)" />
        {[40, 170].map((x) => (
          <g key={x}>
            <rect x={x} y="48" width="110" height="68" rx="4" fill="#060a15" stroke="#1b2541" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <rect key={i} x={x + 10 + (i % 2) * 8} y={58 + i * 9} width={40 + ((i * 23) % 50)} height="4" rx="2" fill={["#c792ea", "#82aaff", "#c3e88d"][i % 3]} opacity="0.85" />
            ))}
            <rect x={x + 50} y="116" width="10" height="16" fill="#1b2541" />
            <rect x={x + 35} y="132" width="40" height="4" rx="2" fill="#1b2541" />
          </g>
        ))}
        <rect x="20" y="138" width="280" height="6" rx="2" fill="#6b4a31" />
        <rect x="132" y="70" width="34" height="62" rx="6" fill="#0e1426" stroke="#5b8cf6" />
        <rect x="137" y="78" width="24" height="10" rx="2" fill="#2563eb" />
        <rect x="137" y="92" width="24" height="6" rx="2" fill="#1b2541" />
        <rect x="137" y="102" width="24" height="6" rx="2" fill="#1b2541" />
      </svg>
    );
  }
  if (id === "content") {
    return (
      <svg viewBox="0 0 320 200" preserveAspectRatio={par} className={className} aria-hidden>
        <defs>
          <radialGradient id="ct-key" cx="35%" cy="40%" r="70%">
            <stop offset="0" stopColor="#f4c98a" stopOpacity="0.45" />
            <stop offset="1" stopColor="#0a0f1e" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="320" height="200" fill="#14110d" />
        <path d="M70 30 H250 V120 Q250 150 280 150 H40 Q70 150 70 120 Z" fill="#d9d3c7" opacity="0.18" />
        <rect width="320" height="200" fill="url(#ct-key)" />
        {/* softbox */}
        <polygon points="40,50 80,40 80,90 40,80" fill="#fff1dc" opacity="0.9" />
        <line x1="60" y1="85" x2="60" y2="170" stroke="#3a3a3a" strokeWidth="2" />
        {/* subject */}
        <rect x="150" y="110" width="28" height="40" rx="2" fill="#cfc6b6" />
        <path d="M158 110 v-18 q6 -6 12 0 v18 z" fill="#05070c" />
        {/* camera on tripod */}
        <rect x="228" y="88" width="34" height="22" rx="3" fill="#16181d" />
        <rect x="210" y="93" width="20" height="12" rx="2" fill="#1f232b" />
        <line x1="245" y1="110" x2="228" y2="170" stroke="#1f232b" strokeWidth="2" />
        <line x1="245" y1="110" x2="262" y2="170" stroke="#1f232b" strokeWidth="2" />
        <line x1="245" y1="110" x2="245" y2="172" stroke="#1f232b" strokeWidth="2" />
        <circle cx="258" cy="92" r="2" fill="#ef4444" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio={par} className={className} aria-hidden>
      <defs>
        <radialGradient id="gr-glow" cx="50%" cy="60%" r="70%">
          <stop offset="0" stopColor="#7dd3fc" stopOpacity="0.3" />
          <stop offset="1" stopColor="#0a0f1e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="320" height="200" fill="#0b1222" />
      <rect width="320" height="200" fill="url(#gr-glow)" />
      {[0, 1, 2].map((c) =>
        [0, 1].map((r) => <rect key={`${c}${r}`} x={44 + c * 80} y={24 + r * 46} width="74" height="40" rx="3" fill="#111a2e" stroke="#1b2541" />),
      )}
      <polyline points="52,56 66,48 80,52 94,38 110,42" fill="none" stroke="#5b8cf6" strokeWidth="2" />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={132 + i * 14} y={60 - i * 7} width="9" height={8 + i * 7} fill="#2563eb" opacity={0.6 + i * 0.1} />
      ))}
      <path d="M130 120 H190 L172 150 V168 H148 V150 Z" fill="#2563eb" opacity="0.25" stroke="#5b8cf6" />
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={140 + i * 10} cy={128 + (i % 2) * 6} r="2" fill="#93b4fb" />
      ))}
    </svg>
  );
}
