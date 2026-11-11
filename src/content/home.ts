import type { DepartmentId } from "./departments";

/**
 * Homepage content below the 3D hero.
 *
 * IMAGERY POLICY: department visuals are AI-generated CONCEPT imagery (or the built-in procedural scenes while no file
 * exists). They are never real client work, real Webly facilities or evidence of completed projects, and the page says so
 * wherever one is shown. To supply an image, drop a WebP at `public/concept/<file>` and set `image` below; until then the
 * procedural scene renders. Record the generator and prompt in docs/HOMEPAGE_IMAGERY.md.
 */
export type ShowcaseEntry = {
  id: DepartmentId;
  /** Eyebrow line above the headline. */
  setting: string;
  headline: string;
  body: string;
  /** Concept image path under /public, or null to use the procedural scene. */
  image: string | null;
  /** Alt text used only when `image` is set. Describes the scene, never implies a real project or place. */
  alt: string;
  /** What the viewer is looking at, in the concept caption. */
  caption: string;
  points: string[];
};

export const showcase: ShowcaseEntry[] = [
  {
    id: "engineering",
    setting: "Software, technology and engineering",
    headline: "Built to be fast, clear and ready to scale.",
    body: "Product thinking, interface design and engineering sit at one table, so what is designed is what ships, and what ships can grow.",
    image: null,
    alt: "Concept image: a dim engineering workspace lit by monitors showing code and interface layouts.",
    caption: "A late-night build desk",
    points: ["Websites and web applications", "Mobile apps", "Custom software and integrations"],
  },
  {
    id: "content",
    setting: "Film, photography and production",
    headline: "Stories shot, cut and designed to be remembered.",
    body: "Planned shoots, careful editing and platform-native design, run as a production rather than a posting schedule.",
    image: null,
    alt: "Concept image: a film and photography stage with a lit backdrop, studio lights and a camera on a stand.",
    caption: "A lit shooting stage",
    points: ["Photo and video shoots", "Editing and post-production", "Social content and design"],
  },
  {
    id: "growth",
    setting: "Marketing, campaigns and analytics",
    headline: "Campaigns that learn from every result.",
    body: "Paid media, landing pages and measurement built together, so each campaign teaches the next one what to change.",
    image: null,
    alt: "Concept image: a dark analytics room with large screens showing campaign and audience dashboards.",
    caption: "A campaign review room",
    points: ["Meta and Google Ads", "Lead generation", "Conversion and measurement"],
  },
];

export const approach = {
  eyebrow: "One integrated studio",
  title: "Each discipline makes the next one stronger.",
  intro: "Engineering, content and growth are planned together, so each step builds on what the one before it learned. Here the three departments share one brief and one timeline.",
  steps: [
    {
      index: "01",
      verb: "Build digital foundations",
      dept: "Digital Engineering",
      text: "The website, product and tracking that everything else stands on, built so later work is faster rather than harder.",
      gives: "Gives the next step: a fast destination and clean measurement.",
    },
    {
      index: "02",
      verb: "Tell compelling brand stories",
      dept: "Content Studio",
      text: "Photography, film and design that give the product a point of view people recognise and remember.",
      gives: "Gives the next step: creative that is worth paying to show.",
    },
    {
      index: "03",
      verb: "Grow demand and measurable outcomes",
      dept: "Growth Lab",
      text: "Campaigns that put the story in front of the right people and report honestly on what it produced.",
      gives: "Feeds back: what worked shapes the next build and the next shoot.",
    },
  ],
  loop: "What we measure in growth informs the next release and the next shoot.",
};

export const howWeWork = {
  eyebrow: "How we work",
  title: "A simple loop, repeated until it works.",
  steps: [
    { verb: "Understand", text: "We learn the business, the audience and what success should mean before anything is proposed." },
    { verb: "Plan", text: "A clear scope, sequence and way of measuring, agreed together in plain language." },
    { verb: "Create", text: "Design, build, shoot and launch, with checkpoints so you see progress as it happens." },
    { verb: "Improve", text: "We review real results and refine, so the work keeps getting better after launch." },
  ],
};

export const close = {
  title: "Start with a conversation about what you want to build.",
  text: "Tell us about the project, the timeline and the outcome you are after. We reply with honest questions and a recommended approach.",
  cta: "Start a project",
  note: "Share as much or as little as you like to begin.",
};
