import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { CtaBand } from "@/components/layout/CtaBand";
import { Reveal } from "@/components/motion/Reveal";
import { DepartmentArt } from "@/components/studio/DepartmentArt";
import { PageHeader, Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section";
import { departments } from "@/content/departments";

export const metadata: Metadata = pageMetadata({ title: "About", path: "/about", description: "Webly Tech is a digital studio that brings engineering, content and growth together under one roof." });

const principles = [
  {
    title: "One brief, three disciplines",
    text: "The product, the content and the acquisition plan are designed together, so nothing is built in isolation and nothing is lost in handover.",
  },
  {
    title: "Measured, not guessed",
    text: "Tracking is part of the build. Decisions about design, creative and budget are made from data you can inspect yourself.",
  },
  {
    title: "Quality you can check",
    text: "Performance budgets, accessibility checks and code review are standard on every engineering project, not optional extras.",
  },
  {
    title: "Honest by default",
    text: "We do not publish invented results, borrowed logos or guaranteed outcomes. Our claims are ones a client has agreed we can make.",
  },
];

const engagement = [
  { title: "Project", text: "A defined scope with a fixed timeline: a website, an app, a launch campaign." },
  { title: "Retainer", text: "An ongoing team for content, campaigns and product iteration, planned month by month." },
  { title: "Audit", text: "An independent review of your product, content or ad accounts with a prioritised action list." },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        id="about-title"
        eyebrow="About Webly Tech"
        title="A studio where the product, the story and the growth engine are built together."
        intro="Most businesses hire a developer, a content agency and an ads specialist separately, then spend months making them work together. Webly Tech puts all three under one roof with one plan, so every release has the content to launch it and the campaigns to grow it."
      />

      <Section tone="deep" space="lg" divided labelledBy="principles-title">
        <SectionHeading id="principles-title" eyebrow="Principles" title="How we work" />
        <Reveal className="mt-14 grid gap-px overflow-hidden border border-white/10 bg-white/10 md:grid-cols-2">
          {principles.map((p, i) => (
            <div key={p.title} data-reveal className="bg-navy-950 p-8 sm:p-10">
              <p className="font-mono text-xs text-electric-300">{String(i + 1).padStart(2, "0")}</p>
              <h3 className="mt-4 font-display text-2xl text-white">{p.title}</h3>
              <p className="mt-3 leading-relaxed text-cream-100/70">{p.text}</p>
            </div>
          ))}
        </Reveal>
      </Section>

      <Section space="lg" labelledBy="studio-title">
        <SectionHeading
          id="studio-title"
          eyebrow="The studio"
          title="Three departments"
          intro="Each department has its own specialists and tools. They share planning, standards and accountability."
        />
        <ul className="mt-14 grid gap-px border border-white/10 bg-white/10 md:grid-cols-3">
          {departments.map((d) => (
            <li key={d.id} className="group relative bg-navy-900">
              <DepartmentArt id={d.id} className="aspect-video w-full" />
              <div className="p-7">
                <p className="font-mono text-xs text-electric-300">{d.index}</p>
                <h3 className="mt-2 font-display text-2xl text-white">
                  <Link href={d.href} className="after:absolute after:inset-0 group-hover:text-electric-300">
                    {d.name}
                  </Link>
                </h3>
                <p className="mt-2 text-sm text-cream-100/70">{d.summary}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section space="md" labelledBy="engage-title" className="pt-0!">
        <SectionHeading id="engage-title" eyebrow="Working together" title="Ways to engage" />
        <dl className="mt-12 grid gap-10 border-t border-white/10 pt-10 md:grid-cols-3">
          {engagement.map((e) => (
            <div key={e.title}>
              <dt className="text-xl font-semibold text-white">{e.title}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-cream-100/70">{e.text}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <CtaBand />
    </>
  );
}
