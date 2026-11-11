import Image from "next/image";
import type { DepartmentId } from "@/content/departments";

/**
 * Concept visual for a department. Renders the supplied concept image when one exists, otherwise a procedural scene
 * (SVG, decorative, no data). Either way it is labelled "Concept": it is not real work, a real facility or a result.
 */
export function ConceptScene({
  id,
  image,
  alt,
  caption,
  className = "",
  priority = false,
}: {
  id: DepartmentId;
  image: string | null;
  alt: string;
  caption: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <figure className={`relative isolate overflow-hidden rounded-card border border-white/10 bg-navy-950 ${className}`}>
      {image ? (
        <Image src={image} alt={alt} fill priority={priority} sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover" />
      ) : (
        <div role="img" aria-label={`Concept visual: ${caption}.`} className="absolute inset-0">
          {id === "engineering" && <EngineeringScene />}
          {id === "content" && <ContentScene />}
          {id === "growth" && <GrowthScene />}
        </div>
      )}
      {/* vignette keeps edges deep without changing the picture */}
      <span aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_40%,transparent_55%,rgba(3,6,14,0.7))]" />
      <figcaption className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-3 text-[0.62rem] uppercase tracking-[0.16em] text-cream-100/75">
        <span>{caption}</span>
        <span className="shrink-0 whitespace-nowrap rounded-control border border-white/15 bg-navy-950/70 px-2 py-1 backdrop-blur-sm">
          {image ? (
            <>
              <span className="sm:hidden">AI concept</span>
              <span className="hidden sm:inline">AI-generated concept</span>
            </>
          ) : (
            <>
              <span className="sm:hidden">Illustrative</span>
              <span className="hidden sm:inline">Concept · illustrative</span>
            </>
          )}
        </span>
      </figcaption>
    </figure>
  );
}

const svgProps = { "aria-hidden": true, viewBox: "0 0 800 500", preserveAspectRatio: "xMidYMid slice", className: "h-full w-full" } as const;

function EngineeringScene() {
  return (
    <svg {...svgProps}>
      <defs>
        <radialGradient id="eg-glow" cx="50%" cy="38%" r="60%">
          <stop offset="0" stopColor="#2563eb" stopOpacity="0.55" />
          <stop offset="1" stopColor="#060a15" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="eg-screen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0f1a33" />
          <stop offset="1" stopColor="#0a1124" />
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill="#060a15" />
      <rect width="800" height="500" fill="url(#eg-glow)" />
      <g stroke="#5b8cf6" strokeOpacity="0.08">
        {Array.from({ length: 16 }, (_, i) => (
          <line key={`v${i}`} x1={i * 50} y1="0" x2={i * 50} y2="500" />
        ))}
        {Array.from({ length: 10 }, (_, i) => (
          <line key={`h${i}`} x1="0" y1={i * 50} x2="800" y2={i * 50} />
        ))}
      </g>
      <rect x="150" y="110" width="330" height="200" rx="6" fill="url(#eg-screen)" stroke="#5b8cf6" strokeOpacity="0.5" />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={170 + (i % 3) * 14} y={130 + i * 19} width={90 + ((i * 53) % 150)} height="6" rx="3" fill="#5b8cf6" opacity={0.25 + (i % 3) * 0.15} />
      ))}
      <rect x="510" y="150" width="190" height="130" rx="6" fill="url(#eg-screen)" stroke="#5b8cf6" strokeOpacity="0.35" />
      <rect x="528" y="168" width="154" height="46" rx="3" fill="#2563eb" opacity="0.28" />
      <rect x="528" y="226" width="70" height="34" rx="3" fill="#5b8cf6" opacity="0.2" />
      <rect x="610" y="226" width="72" height="34" rx="3" fill="#5b8cf6" opacity="0.12" />
      <rect x="290" y="310" width="40" height="40" fill="#0a1124" />
      <rect x="250" y="350" width="120" height="8" rx="4" fill="#0a1124" />
      <rect x="0" y="380" width="800" height="120" fill="#080d1b" />
      <rect x="0" y="380" width="800" height="1" fill="#5b8cf6" opacity="0.35" />
    </svg>
  );
}

function ContentScene() {
  return (
    <svg {...svgProps}>
      <defs>
        <radialGradient id="cg-back" cx="50%" cy="55%" r="55%">
          <stop offset="0" stopColor="#f4c98a" stopOpacity="0.5" />
          <stop offset="0.6" stopColor="#7a4c18" stopOpacity="0.18" />
          <stop offset="1" stopColor="#0a0f1e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cg-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe3b3" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffe3b3" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill="#0a0d16" />
      <rect width="800" height="500" fill="url(#cg-back)" />
      <path d="M170 40 L90 400 L330 400 Z" fill="url(#cg-beam)" opacity="0.55" />
      <path d="M650 40 L560 400 L760 400 Z" fill="url(#cg-beam)" opacity="0.4" />
      <g fill="#05070d" stroke="#f4c98a" strokeOpacity="0.35">
        <rect x="150" y="30" width="44" height="26" rx="3" />
        <rect x="628" y="30" width="44" height="26" rx="3" />
      </g>
      <g fill="#05070d" stroke="#f4c98a" strokeOpacity="0.45">
        <rect x="360" y="240" width="90" height="56" rx="5" />
        <circle cx="450" cy="268" r="16" />
        <path d="M405 296 L355 440 M405 296 L405 450 M405 296 L455 440" fill="none" />
      </g>
      <ellipse cx="400" cy="440" rx="380" ry="46" fill="#f4c98a" opacity="0.1" />
    </svg>
  );
}

function GrowthScene() {
  return (
    <svg {...svgProps}>
      <defs>
        <radialGradient id="gg-glow" cx="70%" cy="30%" r="65%">
          <stop offset="0" stopColor="#7dd3fc" stopOpacity="0.3" />
          <stop offset="1" stopColor="#060a15" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="500" fill="#060a15" />
      <rect width="800" height="500" fill="url(#gg-glow)" />
      <g fill="#0b1426" stroke="#7dd3fc" strokeOpacity="0.28">
        <rect x="70" y="80" width="310" height="190" rx="6" />
        <rect x="410" y="80" width="150" height="190" rx="6" />
        <rect x="590" y="80" width="150" height="190" rx="6" />
        <rect x="70" y="300" width="670" height="110" rx="6" />
      </g>
      <path d="M95 240 C 160 230, 190 190, 240 195 S 310 150, 355 120" fill="none" stroke="#7dd3fc" strokeWidth="2.5" opacity="0.8" />
      <path d="M95 255 C 170 250, 200 225, 250 225 S 320 200, 355 190" fill="none" stroke="#5b8cf6" strokeWidth="2" opacity="0.5" />
      <g fill="#7dd3fc">
        {Array.from({ length: 6 }, (_, i) => {
          const h = 30 + ((i * 37) % 90);
          return <rect key={i} x={430 + i * 22} y={250 - h} width="12" height={h} opacity={0.25 + i * 0.08} />;
        })}
      </g>
      <circle cx="665" cy="175" r="52" fill="none" stroke="#7dd3fc" strokeOpacity="0.5" strokeWidth="10" strokeDasharray="190 140" />
      <g fill="#5b8cf6" opacity="0.3">
        {Array.from({ length: 8 }, (_, i) => (
          <rect key={i} x={95 + i * 82} y="330" width="56" height="8" rx="4" />
        ))}
        {Array.from({ length: 5 }, (_, i) => (
          <rect key={`b${i}`} x={95 + i * 110} y="360" width="80" height="6" rx="3" opacity="0.6" />
        ))}
      </g>
    </svg>
  );
}
