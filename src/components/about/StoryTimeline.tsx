import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/layout";
import { Badge, SectionHeading } from "@/components/ui/section";
import { milestones, storyTracks } from "@/content/about";

/** Placeholders help the team see where verified milestones go. They are never rendered in production. */
const SHOW_PLACEHOLDERS = process.env.NODE_ENV !== "production";

/** Section 02: three-track timeline. Only confirmed milestones are public. */
export function StoryTimeline() {
  const visible = milestones.filter((m) => m.confirmed || SHOW_PLACEHOLDERS);
  const tracks = storyTracks.filter((t) => visible.some((m) => m.track === t.id));
  return (
    <Section id="story" tone="base" space="lg" labelledBy="story-title">
      <SectionHeading
        id="story-title"
        eyebrow="Our story"
        title="Founded in 2024."
        intro="Milestones appear on this page only once they can be verified, in business, in work and in growth."
      />
      <Reveal className={`mt-16 grid gap-12 ${tracks.length > 1 ? "lg:grid-cols-3" : "max-w-xl"}`}>
        {tracks.map((t) => (
          <div key={t.id} data-reveal>
            <h3 className="eyebrow text-electric-300">{t.label}</h3>
            <p className="mt-2 text-sm text-cream-100/60">{t.scope}</p>
            <ol className="relative mt-8 space-y-8 border-l border-white/15 pl-8">
              {visible
                .filter((m) => m.track === t.id)
                .map((m) => (
                  <li key={m.title} className="relative">
                    <span
                      aria-hidden
                      className={`absolute -left-[2.45rem] top-1.5 h-3 w-3 rounded-full ${
                        m.confirmed ? "bg-electric-400 shadow-[0_0_18px_4px_rgba(91,140,246,0.55)]" : "border border-dashed border-cream-100/50 bg-navy-900"
                      }`}
                    />
                    {m.year && <p className="font-mono text-sm text-electric-300">{m.year}</p>}
                    <h4 className="mt-1 font-display text-2xl text-white">{m.title}</h4>
                    {m.text && <p className="mt-2 text-sm leading-relaxed text-cream-100/70">{m.text}</p>}
                    {!m.confirmed && (
                      <p className="mt-3" data-testid="milestone-placeholder">
                        <Badge>Placeholder: awaiting verified fact</Badge>
                      </p>
                    )}
                  </li>
                ))}
            </ol>
          </div>
        ))}
      </Reveal>
    </Section>
  );
}
