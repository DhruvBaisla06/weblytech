import { LazyPhoto } from "./LazyPhoto";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section";
import { leaders, type LeaderProfile } from "@/content/leadership";

function Profile({ leader, index }: { leader: LeaderProfile; index: number }) {
  const flip = index % 2 === 1;
  const titleId = `leader-${leader.id}`;
  return (
    <article aria-labelledby={titleId} className="grid items-start gap-10 lg:grid-cols-12 lg:gap-16">
      <Reveal className={`lg:col-span-5 ${flip ? "lg:order-2" : ""}`}>
        <div data-reveal className="relative">
          {/* Offset hairline frame behind the clipped photograph. */}
          <span aria-hidden className={`absolute -bottom-3 hidden h-full w-full border border-electric-400/40 lg:block ${flip ? "-left-3" : "-right-3"}`} />
          <div className="leader-frame relative aspect-4/5 w-full overflow-hidden bg-navy-800">
            <LazyPhoto
              src={leader.photo.src}
              alt={leader.photo.alt}
              width={leader.photo.width}
              height={leader.photo.height}
              sizes="(min-width: 1024px) 40vw, (min-width: 640px) 80vw, 92vw"
              className="h-full w-full object-cover"
              style={{ objectPosition: leader.photo.objectPosition }}
            />
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-navy-950/80 to-transparent" />
          </div>
        </div>
      </Reveal>

      <Reveal className="lg:col-span-7">
        <p data-reveal className="eyebrow text-electric-300">
          {leader.designation}
        </p>
        <h3 data-reveal id={titleId} className="heading-headline mt-4 text-white">
          {leader.name}
        </h3>
        {leader.positioning && (
          <p data-reveal className="mt-3 text-sm uppercase tracking-[0.14em] text-cream-100/60">
            {leader.positioning}
          </p>
        )}

        <blockquote data-reveal className="mt-8 border-l-2 border-electric-400 pl-6">
          <p className="font-display text-2xl italic leading-snug text-white sm:text-3xl">&ldquo;{leader.quote}&rdquo;</p>
        </blockquote>

        <div data-reveal className="mt-8 space-y-4 leading-relaxed text-cream-100/75">
          {leader.bio.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>

        {leader.groups?.map((g) => (
          <div key={g.title} data-reveal className="mt-8">
            <h4 className="eyebrow text-cream-100/60">{g.title}</h4>
            <ul className="mt-3 space-y-3 border-t border-white/10 pt-4 text-sm leading-relaxed text-cream-100/75">
              {g.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}

        {leader.expertise && (
          <div data-reveal className="mt-8">
            <h4 className="eyebrow text-cream-100/60">Areas of expertise</h4>
            <ul className="mt-3 grid gap-x-8 gap-y-2 border-t border-white/10 pt-4 text-sm text-cream-100/75 sm:grid-cols-2">
              {leader.expertise.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        )}

        {leader.industries && (
          <div data-reveal className="mt-8">
            <h4 className="eyebrow text-cream-100/60">Industry exposure</h4>
            <p className="mt-3 border-t border-white/10 pt-4 text-sm leading-relaxed text-cream-100/75">{leader.industries.join(", ")}</p>
          </div>
        )}

        {leader.vision && (
          <div data-reveal className="mt-8">
            <h4 className="eyebrow text-cream-100/60">Vision</h4>
            <p className="mt-3 border-t border-white/10 pt-4 leading-relaxed text-cream-100/75">{leader.vision}</p>
          </div>
        )}
      </Reveal>
    </article>
  );
}

/** Section 04: three editorial profiles. Content and photographs come from content/leadership.ts. */
export function Leadership() {
  return (
    <Section tone="deep" space="lg" divided labelledBy="leadership-title">
      <SectionHeading id="leadership-title" eyebrow="Leadership" title="The people behind Webly Tech." />
      <div className="mt-20 space-y-28 sm:space-y-36">
        {leaders.map((l, i) => (
          <Profile key={l.id} leader={l} index={i} />
        ))}
      </div>
    </Section>
  );
}
