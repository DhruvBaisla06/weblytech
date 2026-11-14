import type { DepartmentId } from "@/content/departments";
import { getProjectsForDepartment } from "@/lib/server/portfolio";
import type { DeliverableGroup, Faq, Offering, ProcessStep } from "@/content/services";
import { Reveal } from "@/components/motion/Reveal";
import { ProjectCard } from "@/components/work/ProjectCard";

/* ------------------------------------------------------------------
   Offerings: each department presents its services differently.
   ------------------------------------------------------------------ */
export function Offerings({ id, offerings }: { id: DepartmentId; offerings: Offering[] }) {
  if (id === "engineering") {
    return (
      <Reveal className="grid gap-px overflow-hidden rounded-lg border border-electric-400/20 bg-electric-400/20 md:grid-cols-2">
        {offerings.map((o, i) => (
          <article key={o.title} data-reveal className="bg-navy-900 p-7 sm:p-9">
            <p className="font-mono text-xs text-electric-300">
              {"<"}service id=&quot;{String(i + 1).padStart(2, "0")}&quot;{">"}
            </p>
            <h3 className="mt-3 text-2xl font-semibold text-white">{o.title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-cream-100/70">{o.description}</p>
            <ul className="mt-5 space-y-1.5 font-mono text-[0.8rem] text-cream-100/80">
              {o.deliverables.map((d) => (
                <li key={d}>
                  <span className="text-electric-400">→</span> {d}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </Reveal>
    );
  }
  if (id === "content") {
    return (
      <Reveal className="divide-y divide-navy-900/15 border-y border-navy-900/15">
        {offerings.map((o, i) => (
          <article key={o.title} data-reveal className="grid gap-6 py-10 md:grid-cols-[120px_1fr_1fr] md:gap-10">
            <p className="font-display text-6xl italic leading-none text-[#b07a3c]">{String(i + 1).padStart(2, "0")}</p>
            <div>
              <h3 className="font-display text-3xl text-navy-900">{o.title}</h3>
              <p className="mt-3 leading-relaxed text-navy-900/70">{o.description}</p>
            </div>
            <ul className="flex flex-wrap content-start gap-2">
              {o.deliverables.map((d) => (
                <li key={d} className="rounded-full border border-navy-900/20 px-3 py-1.5 text-sm text-navy-900/80">
                  {d}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </Reveal>
    );
  }
  return (
    <Reveal className="overflow-hidden rounded-card border border-white/10">
      <div className="hidden grid-cols-[1.1fr_1.6fr_1.8fr] gap-6 border-b border-white/10 bg-white/3 px-6 py-3 font-mono text-[0.7rem] uppercase tracking-[0.14em] text-sky-300/70 md:grid">
        <span>Channel</span>
        <span>What we do</span>
        <span>Deliverables</span>
      </div>
      {offerings.map((o) => (
        <article key={o.title} data-reveal className="grid gap-3 border-b border-white/10 px-6 py-7 last:border-b-0 md:grid-cols-[1.1fr_1.6fr_1.8fr] md:gap-6">
          <h3 className="text-xl font-semibold text-white">
            <span className="mr-2 inline-block h-2 w-2 rounded-full bg-sky-300" aria-hidden />
            {o.title}
          </h3>
          <p className="text-sm leading-relaxed text-cream-100/70">{o.description}</p>
          <ul className="flex flex-wrap gap-2">
            {o.deliverables.map((d) => (
              <li key={d} className="rounded-md bg-sky-300/10 px-2.5 py-1 font-mono text-[0.72rem] text-sky-200">
                {d}
              </li>
            ))}
          </ul>
        </article>
      ))}
    </Reveal>
  );
}

/* ------------------------------------------------------------------
   Process
   ------------------------------------------------------------------ */
export function Process({ id, steps }: { id: DepartmentId; steps: ProcessStep[] }) {
  if (id === "content") {
    return (
      <Reveal>
        <ol className="grid gap-4 md:grid-cols-5">
          {steps.map((s, i) => (
            <li key={s.title} data-reveal className="relative rounded-sm bg-navy-900 p-5 text-cream-50">
              {/* film-strip perforations */}
              <span aria-hidden className="absolute inset-x-3 top-1.5 flex justify-between">
                {Array.from({ length: 6 }, (_, k) => (
                  <span key={k} className="h-1.5 w-2.5 rounded-[1px] bg-cream-50/25" />
                ))}
              </span>
              <p className="mt-3 font-mono text-[0.7rem] text-[#e6b778]">SCENE {i + 1}</p>
              <h3 className="mt-2 font-display text-2xl">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-cream-100/70">{s.description}</p>
            </li>
          ))}
        </ol>
      </Reveal>
    );
  }
  const accent = id === "engineering" ? "text-electric-300 border-electric-400/40" : "text-sky-300 border-sky-300/40";
  return (
    <Reveal>
      <ol className="relative grid gap-8 md:grid-cols-5 md:gap-6">
        <span aria-hidden className="absolute left-0 right-0 top-5 hidden h-px bg-white/10 md:block" />
        {steps.map((s, i) => (
          <li key={s.title} data-reveal className="relative">
            <span className={`relative z-10 grid h-10 w-10 place-items-center rounded-full border bg-navy-900 font-mono text-sm ${accent}`}>
              {i + 1}
            </span>
            <h3 className="mt-5 text-lg font-semibold text-white">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-cream-100/65">{s.description}</p>
          </li>
        ))}
      </ol>
    </Reveal>
  );
}

/* ------------------------------------------------------------------
   Related projects (from the published portfolio)
   ------------------------------------------------------------------ */
export async function RelatedWork({ id, light = false }: { id: DepartmentId; light?: boolean }) {
  const all = await getProjectsForDepartment(id);
  // Prefer projects led by this department, then those it contributed to.
  const items = [...all.filter((p) => p.department === id), ...all.filter((p) => p.department !== id)].slice(0, 3);
  if (!items.length) {
    return (
      <p className={`max-w-xl rounded-card border p-6 text-sm ${light ? "border-navy-900/10 text-navy-900/70" : "border-white/10 text-cream-100/70"}`}>
        Projects for this team will appear here as they are published.
      </p>
    );
  }
  return (
    <div>
      <ul className="grid gap-6 md:grid-cols-3">
        {items.map((p) => (
          <li key={p.slug}>
            <ProjectCard project={p} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DemoFrame({
  title,
  description,
  children,
  label = "Interactive demo",
  tone = "dark",
}: {
  title: string;
  description: string;
  children: React.ReactNode;
  label?: string;
  tone?: "dark" | "light";
}) {
  return (
    <figure className="flex min-w-0 flex-col gap-5">
      <div>
        <p className={`eyebrow ${tone === "light" ? "text-[#845619]" : "text-electric-300"}`}>{label}</p>
        <h3 className={`mt-2 text-2xl font-semibold ${tone === "light" ? "font-display text-navy-900" : "text-white"}`}>{title}</h3>
        <figcaption className={`mt-2 max-w-xl text-sm leading-relaxed ${tone === "light" ? "text-navy-900/65" : "text-cream-100/65"}`}>
          {description}
        </figcaption>
      </div>
      {children}
    </figure>
  );
}

/* ------------------------------------------------------------------
   Deliverables: what the client actually receives, grouped by stage.
   ------------------------------------------------------------------ */
type Tone = "engineering" | "content" | "growth";

export function Deliverables({ groups, tone }: { groups: DeliverableGroup[]; tone: Tone }) {
  const light = tone === "content";
  const accent = tone === "engineering" ? "text-electric-300" : tone === "growth" ? "text-sky-300" : "text-[#8f6126]"; /* content tone sits on cream: #8f6126 is 5.07:1 there (the old #b07a3c was 3.48:1 at 12 px) */
  return (
    <Reveal className={`grid gap-px overflow-hidden rounded-card border md:grid-cols-3 ${light ? "border-navy-900/15 bg-navy-900/15" : "border-white/10 bg-white/10"}`}>
      {groups.map((g, i) => (
        <div key={g.title} data-reveal className={`p-7 sm:p-8 ${light ? "bg-cream-50" : tone === "growth" ? "bg-navy-950" : "bg-navy-900"}`}>
          <p className={`font-mono text-xs ${accent}`}>{String(i + 1).padStart(2, "0")}</p>
          <h3 className={`mt-3 text-xl font-semibold ${light ? "font-display text-2xl font-normal text-navy-900" : "text-white"}`}>{g.title}</h3>
          <ul className={`mt-5 space-y-2.5 text-sm ${light ? "text-navy-900/80" : "text-cream-100/80"}`}>
            {g.items.map((item) => (
              <li key={item} className="flex gap-3">
                <svg aria-hidden viewBox="0 0 16 16" className={`mt-0.5 h-4 w-4 shrink-0 ${accent}`} fill="none" stroke="currentColor" strokeWidth={1.8}>
                  <path d="M3 8.5l3 3 7-7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {item}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Reveal>
  );
}

/* ------------------------------------------------------------------
   FAQs: native details/summary (keyboard + screen reader friendly,
   works without JS) plus FAQPage structured data.
   ------------------------------------------------------------------ */
export function Faqs({ faqs, tone }: { faqs: Faq[]; tone: Tone }) {
  const light = tone === "content";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
  };
  return (
    <div className={`divide-y border-y ${light ? "divide-navy-900/15 border-navy-900/15" : "divide-white/10 border-white/10"}`}>
      {faqs.map((f) => (
        <details key={f.question} className="group py-1">
          <summary
            className={`flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden ${
              light ? "text-navy-900" : "text-white"
            }`}
          >
            {f.question}
            <span
              aria-hidden
              className={`grid h-8 w-8 shrink-0 place-items-center rounded-control border transition-transform duration-300 group-open:rotate-45 ${
                light ? "border-navy-900/20" : "border-white/20"
              }`}
            >
              +
            </span>
          </summary>
          <p className={`max-w-3xl pb-6 leading-relaxed ${light ? "text-navy-900/70" : "text-cream-100/70"}`}>{f.answer}</p>
        </details>
      ))}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\u003c") }} />
    </div>
  );
}
