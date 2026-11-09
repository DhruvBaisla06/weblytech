/**
 * Illustrated production set for the Content Studio hero: cyclorama,
 * key and fill softboxes casting light, a back light, a cinema camera on a
 * tripod with its tally lit, and a creator on a stool. Pure SVG + CSS, so
 * it costs nothing to render; the slow light "breathing" stops under
 * reduced motion via the global animation reset.
 */
export function HeroSet({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 560 420" className={className} role="img" aria-label="Illustration of a film set with softboxes, a camera on a tripod and a creator in front of a curved backdrop">
      <defs>
        <radialGradient id="hs-key" cx="0.25" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#ffe7c7" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffe7c7" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hs-cyc" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9e0cd" stopOpacity="0.32" />
          <stop offset="1" stopColor="#e9e0cd" stopOpacity="0.12" />
        </linearGradient>
        <linearGradient id="hs-beam" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff1dc" stopOpacity="0.5" />
          <stop offset="1" stopColor="#fff1dc" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* cyclorama */}
      <path d="M90 40 H470 V250 Q470 300 520 300 H40 Q90 300 90 250 Z" fill="url(#hs-cyc)" />
      <rect x="0" y="0" width="560" height="420" fill="url(#hs-key)" className="motion-safe:animate-[breathe_7s_ease-in-out_infinite]" />

      {/* truss + back light */}
      <line x1="120" y1="28" x2="440" y2="28" stroke="#5a4c3d" strokeWidth="3" />
      {[170, 280, 390].map((x) => (
        <g key={x}>
          <rect x={x - 9} y="30" width="18" height="16" rx="3" fill="#2a231d" />
          <circle cx={x} cy="46" r="4" fill="#ffe2b8" opacity="0.9" />
        </g>
      ))}

      {/* key softbox, left, with beam */}
      <polygon points="92,120 210,215 250,330 60,330" fill="url(#hs-beam)" className="motion-safe:animate-[breathe_7s_ease-in-out_infinite]" />
      <line x1="72" y1="150" x2="72" y2="330" stroke="#4a4038" strokeWidth="3" />
      {[-1, 0, 1].map((k) => (
        <line key={k} x1="72" y1="330" x2={72 + k * 22} y2="352" stroke="#4a4038" strokeWidth="2.5" />
      ))}
      <polygon points="38,92 108,108 108,168 38,184" fill="#fff4e6" />
      <polygon points="38,92 108,108 108,168 38,184" fill="none" stroke="#2a231d" strokeWidth="4" />

      {/* fill softbox, right */}
      <polygon points="466,150 360,230 330,330 500,330" fill="url(#hs-beam)" opacity="0.45" />
      <line x1="486" y1="170" x2="486" y2="330" stroke="#4a4038" strokeWidth="3" />
      {[-1, 0, 1].map((k) => (
        <line key={k} x1="486" y1="330" x2={486 + k * 20} y2="350" stroke="#4a4038" strokeWidth="2.5" />
      ))}
      <polygon points="520,124 462,136 462,184 520,196" fill="#fff4e6" opacity="0.7" />

      {/* creator on a stool */}
      <g>
        <rect x="262" y="292" width="40" height="8" rx="2" fill="#2a231d" />
        <line x1="270" y1="300" x2="266" y2="340" stroke="#2a231d" strokeWidth="3" />
        <line x1="294" y1="300" x2="298" y2="340" stroke="#2a231d" strokeWidth="3" />
        <path d="M252 296 Q252 238 282 234 Q312 238 312 296 Z" fill="#1d1a17" />
        <ellipse cx="282" cy="212" rx="17" ry="21" fill="#c9a77f" />
        <path d="M265 206 Q265 186 282 186 Q299 186 299 206 Q292 196 282 196 Q272 196 265 206 Z" fill="#14110e" />
        {/* rim from the back light */}
        <path d="M266 200 Q268 188 282 187" stroke="#dfe8ff" strokeWidth="1.5" fill="none" opacity="0.8" />
      </g>

      {/* camera on tripod, foreground right */}
      <g>
        <line x1="400" y1="300" x2="372" y2="400" stroke="#16181d" strokeWidth="4" />
        <line x1="400" y1="300" x2="428" y2="400" stroke="#16181d" strokeWidth="4" />
        <line x1="400" y1="300" x2="400" y2="404" stroke="#16181d" strokeWidth="4" />
        <rect x="374" y="262" width="58" height="38" rx="4" fill="#16181d" />
        <rect x="344" y="268" width="32" height="24" rx="3" fill="#1f232b" />
        <rect x="336" y="264" width="10" height="32" rx="2" fill="#16181d" />
        <rect x="416" y="240" width="34" height="22" rx="2" fill="#0b0d12" stroke="#2a2f3a" />
        <rect x="419" y="243" width="28" height="16" fill="#8a6036" opacity="0.8" />
        <circle cx="427" cy="270" r="3" fill="#ef4444" className="motion-safe:animate-[rec-pulse_1.6s_ease-in-out_infinite]" />
      </g>

      {/* floor line */}
      <line x1="0" y1="404" x2="560" y2="404" stroke="#3a3128" />
    </svg>
  );
}
