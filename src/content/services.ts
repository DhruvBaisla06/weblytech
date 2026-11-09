import type { DepartmentId } from "./departments";

export type Offering = { title: string; description: string; deliverables: string[] };
export type ProcessStep = { title: string; description: string };
export type Faq = { question: string; answer: string };
export type DeliverableGroup = { title: string; items: string[] };

export type ServiceDetail = {
  id: DepartmentId;
  metaTitle: string;
  metaDescription: string;
  intro: string;
  /** One-sentence proposition shown under the hero headline. */
  proposition: string;
  offerings: Offering[];
  process: ProcessStep[];
  deliverables: DeliverableGroup[];
  faqs: Faq[];
  cta: { label: string; title: string; text: string };
};

/* ------------------------------------------------------------------
   Department-specific extras
   ------------------------------------------------------------------ */

/** Engineering technology stack. Tools, not endorsements or partnerships. */
export const techStack: { group: string; items: string[] }[] = [
  { group: "Frontend", items: ["TypeScript", "React", "Next.js", "Tailwind CSS", "Three.js"] },
  { group: "Mobile", items: ["React Native", "Expo", "Swift / Kotlin when native is required"] },
  { group: "Backend", items: ["Node.js", "PostgreSQL", "REST & GraphQL APIs", "Background jobs & queues"] },
  { group: "Commerce & CMS", items: ["Headless commerce platforms", "Headless CMS", "Payment providers"] },
  { group: "Infrastructure", items: ["Edge hosting", "CI/CD pipelines", "Error monitoring", "Automated backups"] },
  { group: "Quality", items: ["Type checking", "Automated tests", "Accessibility audits", "Performance budgets"] },
];

/** Platforms the Content Studio produces for. */
export const platforms: { name: string; formats: string }[] = [
  { name: "Instagram", formats: "Reels, carousels, stories, feed posts" },
  { name: "YouTube", formats: "Long-form video, Shorts, thumbnails" },
  { name: "Facebook", formats: "Video, posts, events, community" },
  { name: "TikTok", formats: "Short-form vertical video" },
  { name: "LinkedIn", formats: "Thought leadership, company updates, video" },
  { name: "Website & email", formats: "Hero films, product imagery, newsletter assets" },
];

/** How Growth Lab reports, in plain language. */
export const reportingModel: { cadence: string; title: string; text: string }[] = [
  {
    cadence: "Live",
    title: "Shared dashboard",
    text: "A dashboard connected to your ad accounts, analytics and CRM, so you can check spend, leads and cost per lead whenever you want.",
  },
  {
    cadence: "Weekly",
    title: "Optimisation notes",
    text: "A short written update: what we changed, why, and which tests are running. Changes are logged so nothing happens silently.",
  },
  {
    cadence: "Monthly",
    title: "Performance review",
    text: "Results against the targets we agreed, what we learned, and the plan and budget recommendation for the next month.",
  },
  {
    cadence: "Always",
    title: "Honest attribution",
    text: "We report platform-reported and CRM-verified numbers separately and explain the difference, rather than presenting the most flattering figure.",
  },
];

/* ------------------------------------------------------------------ */

export const services: Record<DepartmentId, ServiceDetail> = {
  engineering: {
    id: "engineering",
    metaTitle: "Digital Engineering",
    metaDescription:
      "Website development, e-commerce, mobile apps, web applications, custom software and product engineering from Webly Tech's Digital Engineering department.",
    intro:
      "We design and build the digital products a business runs on: fast marketing sites, online stores, mobile apps, web applications and the custom software that connects them. Every build ships with performance budgets, accessibility checks and the analytics your growth team will need.",
    proposition: "One team takes your product from the first commit to a fast, accessible, measurable launch, and keeps improving it after.",
    offerings: [
      {
        title: "Website development",
        description: "Marketing sites and content platforms engineered for speed, search visibility and easy editing.",
        deliverables: ["Information architecture", "Design system", "Next.js build", "CMS integration", "Performance & SEO audit"],
      },
      {
        title: "E-commerce",
        description: "Online stores with fast product pages, a checkout that converts and the integrations your operations need.",
        deliverables: ["Storefront build", "Catalogue & search", "Checkout & payments", "Inventory & shipping integrations"],
      },
      {
        title: "Mobile apps",
        description: "Cross-platform iOS and Android apps with native-feeling interaction and reliable offline behaviour.",
        deliverables: ["UX flows & prototypes", "React Native build", "API integration", "App Store & Play release"],
      },
      {
        title: "Web applications",
        description: "Dashboards, portals and SaaS products with secure authentication, roles and real-time data.",
        deliverables: ["Product discovery", "Application architecture", "Frontend & backend build", "Automated testing"],
      },
      {
        title: "Custom software",
        description: "Internal tools, integrations and automations that remove manual work from your operations.",
        deliverables: ["Process mapping", "Integration design", "Admin tooling", "Documentation & handover"],
      },
      {
        title: "Product engineering",
        description: "An embedded product team that owns a roadmap with you: discovery, releases, analytics and iteration.",
        deliverables: ["Roadmap & prioritisation", "Release cadence", "Product analytics", "Ongoing maintenance"],
      },
    ],
    process: [
      { title: "Discover", description: "Workshops, technical audit and a written scope with clear priorities and risks." },
      { title: "Design", description: "Wireframes, prototypes and a design system validated before code is written." },
      { title: "Build", description: "Short iterations with preview deployments you can click through every week." },
      { title: "Launch", description: "Performance, accessibility and security checks, then a monitored release." },
      { title: "Evolve", description: "Ongoing support, analytics review and a roadmap for the next release." },
    ],
    deliverables: [
      { title: "Before build", items: ["Written scope and estimate", "Technical architecture", "Clickable prototype", "Design system"] },
      { title: "During build", items: ["Weekly preview deployments", "Source code in your repository", "Automated test suite", "Progress notes"] },
      { title: "At launch", items: ["Production deployment", "Analytics and event tracking", "Accessibility and performance report", "Handover documentation"] },
    ],
    faqs: [
      {
        question: "Who owns the code?",
        answer: "You do. Code lives in a repository you control from day one, and handover documentation is part of every project.",
      },
      {
        question: "How long does a website or app take?",
        answer: "It depends on scope. After discovery we give a written timeline with milestones, and you see a working preview every week so progress is never a surprise.",
      },
      {
        question: "Can you work with our existing system?",
        answer: "Yes. We start with a technical audit and recommend whether to extend, refactor or rebuild, with the trade-offs written down.",
      },
      {
        question: "Do you support the product after launch?",
        answer: "Yes, through ongoing support or a product engineering retainer covering maintenance, monitoring and new releases.",
      },
    ],
    cta: {
      label: "Build your product",
      title: "Planning a website, app or platform?",
      text: "Share what you are building and where it needs to be. We will come back with questions, a recommended stack and a realistic timeline.",
    },
  },
  content: {
    id: "content",
    metaTitle: "Content Studio",
    metaDescription:
      "Social media strategy and management, video shoots, reels, editing and graphic design for YouTube, Instagram, Facebook and more from Webly Tech's Content Studio.",
    intro:
      "Our studio plans, shoots, edits and publishes content built for the way each platform is actually watched. One shoot day becomes a hero film, short-form cutdowns, photography and a month of posts, all on brand.",
    proposition: "Strategy, production and publishing from one studio, so every frame you post is planned, on brand and made for its platform.",
    offerings: [
      {
        title: "Social media strategy",
        description: "Audience research, positioning and a channel plan that says what to post, where, how often and why.",
        deliverables: ["Audience & competitor review", "Content pillars", "Channel plan", "Success measures"],
      },
      {
        title: "Social media management",
        description: "Calendars, publishing and community management across the platforms your audience uses.",
        deliverables: ["Monthly content calendar", "Publishing & scheduling", "Community management", "Monthly reporting"],
      },
      {
        title: "Brand shoots & video",
        description: "Studio and on-location production with cinema cameras, lighting and a crew sized to the brief.",
        deliverables: ["Creative concept", "Shot list & call sheet", "Studio or location shoot", "Product & lifestyle photography"],
      },
      {
        title: "Reels & short-form",
        description: "Vertical video with hooks in the first second, captions and pacing built for Reels, Shorts and TikTok.",
        deliverables: ["Hook & script variants", "Vertical edits", "Captions & sound design", "Trend adaptations"],
      },
      {
        title: "Editing & post-production",
        description: "Edits cut for every format: 16:9 for YouTube, 9:16 for Reels and Shorts, 1:1 and 4:5 for feeds.",
        deliverables: ["Offline & online edit", "Colour grade", "Sound design", "Format cutdowns"],
      },
      {
        title: "Graphic design",
        description: "Brand-consistent graphics, thumbnails, carousels and templates your team can reuse.",
        deliverables: ["Social templates", "YouTube thumbnails", "Carousel design", "Motion graphics"],
      },
    ],
    process: [
      { title: "Brief", description: "Audience, platforms, tone and what the content needs to make people do." },
      { title: "Plan", description: "Concepts, scripts, shot lists and a content calendar signed off in advance." },
      { title: "Shoot", description: "Efficient production days that capture material for many formats at once." },
      { title: "Edit", description: "Edits, grades, captions and cutdowns reviewed through a simple approval flow." },
      { title: "Publish", description: "Scheduling, community management and monthly review of what resonated." },
    ],
    deliverables: [
      { title: "Planning", items: ["Content strategy", "Monthly calendar", "Scripts and shot lists", "Brand templates"] },
      { title: "Production", items: ["Shoot days with crew and lighting", "Raw footage and selects", "Photography", "Behind-the-scenes clips"] },
      { title: "Delivery", items: ["Edits for every format", "Thumbnails and carousels", "Captions and copy", "Scheduled posts and a monthly report"] },
    ],
    faqs: [
      {
        question: "Do we need to come to your studio?",
        answer: "No. We shoot in our studio or on location at your business, whichever suits the brief.",
      },
      {
        question: "How much content does one shoot day produce?",
        answer: "It depends on the brief. We plan shoots so one day covers several formats and weeks of posts, and agree the exact output list before the shoot.",
      },
      {
        question: "Who approves what gets posted?",
        answer: "You do. Every calendar and edit goes through an approval step before anything is published.",
      },
      {
        question: "Can you work with our existing brand guidelines?",
        answer: "Yes. We build templates from your guidelines, or help you create them if they do not exist yet.",
      },
    ],
    cta: {
      label: "Create with us",
      title: "Need content people stop scrolling for?",
      text: "Tell us about your brand, platforms and cadence. We will suggest a production plan that fits your goals and budget.",
    },
  },
  growth: {
    id: "growth",
    metaTitle: "Growth Lab",
    metaDescription:
      "Paid advertising on Meta and Google, lead generation, conversion tracking, landing page optimization, retargeting and conversion rate optimization from Webly Tech's Growth Lab.",
    intro:
      "Growth Lab runs paid acquisition as a measured system: clean tracking, structured campaigns, landing pages built to convert and a lead pipeline your sales team can act on. We report what happened, what we learned and what we will test next.",
    proposition: "Paid media, landing pages and lead handling run as one accountable system, with every result measured and explained.",
    offerings: [
      {
        title: "Paid advertising",
        description: "Meta and Google campaigns structured for testing creative, audiences and offers, with budgets moved toward what works.",
        deliverables: ["Account & campaign structure", "Creative testing plan", "Budget pacing", "Weekly optimisation"],
      },
      {
        title: "Lead generation",
        description: "Lead capture flows, qualification and routing into your CRM so no enquiry is lost.",
        deliverables: ["Lead forms & landing pages", "Qualification rules", "CRM routing", "Follow-up automation"],
      },
      {
        title: "Conversion tracking",
        description: "Events, conversions and offline outcomes measured correctly before budget scales.",
        deliverables: ["Pixel & Conversions API", "GA4 events", "Offline conversion import", "UTM governance"],
      },
      {
        title: "Landing page optimization",
        description: "Pages that match the ad's promise, load fast and make the next step obvious.",
        deliverables: ["Message-match audit", "Page builds or rewrites", "Form optimisation", "Speed improvements"],
      },
      {
        title: "Retargeting",
        description: "Respectful follow-up for people who showed interest, with frequency caps and exclusions.",
        deliverables: ["Audience definitions", "Sequenced creative", "Frequency & exclusion rules", "Cross-channel coordination"],
      },
      {
        title: "Conversion rate optimization",
        description: "Structured experiments on pages, offers and funnels, prioritised by expected impact.",
        deliverables: ["Funnel analysis", "Hypothesis backlog", "A/B testing", "Experiment reports"],
      },
    ],
    process: [
      { title: "Audit", description: "Tracking, attribution, account structure and funnel reviewed end to end." },
      { title: "Instrument", description: "Events, conversions and CRM connections fixed before spend scales." },
      { title: "Launch", description: "Campaigns and landing pages launched with a written testing plan." },
      { title: "Optimise", description: "Weekly changes driven by data, with every test and result logged." },
      { title: "Scale", description: "Budget moved toward what works, with reporting your finance team trusts." },
    ],
    deliverables: [
      { title: "Foundation", items: ["Tracking and attribution audit", "Conversion tracking setup", "CRM integration", "Audience definitions"] },
      { title: "Campaigns", items: ["Campaign structure and creative", "Landing pages", "Testing plan", "Retargeting sequences"] },
      { title: "Reporting", items: ["Live dashboard", "Weekly optimisation notes", "Monthly performance review", "Experiment log"] },
    ],
    faqs: [
      {
        question: "Do you guarantee results?",
        answer: "No. Nobody can honestly guarantee ad results. We commit to a clear plan, correct measurement, disciplined testing and transparent reporting.",
      },
      {
        question: "Who owns the ad accounts?",
        answer: "You do. Campaigns run in accounts owned by your business, with us added as partners, so you keep all data and history.",
      },
      {
        question: "Is ad spend included in your fee?",
        answer: "No. Ad spend is paid directly to the platforms from your account, separately from our fee, so you always see exactly what was spent.",
      },
      {
        question: "What if our tracking is broken?",
        answer: "That is usually where we start. Fixing measurement first means every later decision is based on real numbers.",
      },
    ],
    cta: {
      label: "Grow your business",
      title: "Ready to make paid acquisition accountable?",
      text: "Share your current channels, goals and tracking setup. We will tell you honestly what we would fix first.",
    },
  },
};
