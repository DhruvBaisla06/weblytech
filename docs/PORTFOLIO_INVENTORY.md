# Portfolio inventory

**Source:** `Webly Tech Portfolio.pdf`, created in Canva, author metadata "nishtha Sharma", 30 pages at 1440×810, dated
7 August 2026. It was read from the copy in Downloads named `Webly Tech Portfolio.pdf_20260807_094528_0000 2.pdf`. Other
portfolio PDF versions in Downloads were not used.

Everything below is transcribed from the PDF. Nothing was added. The records live in `src/content/projects.ts`, are imported
into the CRM with `npm run db:seed` (or CRM → Portfolio → Import), and are then managed in CRM → Portfolio.

## Brand and company information found

| Item | Value in the PDF | Used where |
|---|---|---|
| Positioning | "Creative Growth Agency"; "Strategy, design, development, marketing, automation, and digital experiences for businesses built to grow." | About copy, design direction |
| Tagline | "We Build Digital Products That Dominate." (existing site tagline) | Header, footer |
| Statements | "A studio for brand momentum.", "Less noise, more memory.", "Make the brand feel inevitable.", "Paid media, with taste.", "Let's build a brand people remember." | Available for copy; not all used |
| Services (page 4) | Social Media Management, Performance Marketing, Meta Ads, Content Strategy, Brand Shoots / Reels Production, Web apps / Software Development | Service pages, configurator |
| Production (page 26) | Reels, Photography, Brand Shoots, Commercial Videos, Behind the Scenes | Content Studio |
| Paid media (page 27) | Lead Generation, Brand Awareness, Creative Testing, Campaign Strategy. "Meta campaigns shaped by creative testing, clear objectives and brand-safe visual language. No vanity metrics." | Growth Lab |
| Process (page 28) | Discover, Shoot, Create, Launch, Optimise, Scale | Available for process sections |
| Why us (page 29) | Taste-led creative direction; Social systems, not random posts; Production built for consistency; Paid campaigns led by content; Luxury restraint with commercial clarity | About principles |
| Contact (page 30) | contact@webly.in · +91 93110 84846 · +91 80767 53004 · www.weblytech.in (as printed; the owner has since confirmed different published details, see below) | Footer, contact page, privacy, emails (`contactDefaults`) |
| Visual identity | Editorial serif headings (Playfair-like), pale blue `#f3f7fd`-style backgrounds, black text, bright blue accent, gradient blue "W" monogram | `DESIGN_SYSTEM.md` |

**Decided by the owner (B6 OD-01 to OD-03):** website `https://www.weblytech.in`; public and notification email `contact@weblytech.in`;
primary phone +91 80767 53004 and secondary +91 93110 84846 (both on WhatsApp); hours Monday–Saturday, 10 AM–7 PM IST. The `contact@webly.in`
address printed in the PDF is no longer published: ownership of `webly.in` is not established and its public DNS does not accept mail.

## Client work (19 entries, all labelled "Client showcase" or listed under "Selected Brands")

The PDF presents every entry below as client work. **Client permission to be named publicly** is the owner's
responsibility. The PDF is the owner's own published material, so the names are used as given.

| # | Page | Brand | Handle | Industry (PDF) | Services (PDF) | Link in PDF | Notes |
|---|---|---|---|---|---|---|---|
| 1 | 7 | World of Wellness & Skin | @worldofwellnessandskin | Wellness clinic | Full stack¹ | reel DY2ZxpNP7xt | Link is reused on pages 23–25 |
| 2 | 8 | Parryah Infra | @parryahinfra | Property seller | Full stack¹ | reel DZNawWXp7jw | |
| 3 | 9 | Tama Brewery & World Kitchen | @tamabreweryandworldkitchen | Luxury aesthetic café | Brand shoots, SMM | reel Cu9Uc1nMO9L | **Resolved:** headline said "Brewberry"; logo and handle say "Brewery & World Kitchen" |
| 4 | 10 | SOHA Group | @sohagroupofficial | Real estate | Full stack¹ | profile link | No specific reel |
| 5 | 11 | Omaxe Ltd | @omaxeltd | Real estate | Full stack¹ | reel DZ1QP3pDYjF | Listed company: confirm scope and naming permission. **On hold (2026-11-14):** not shown publicly until naming permission, the services actually delivered, the agency relationship and media rights are confirmed (OD-08). The full record is kept and can be restored |
| 6 | 12 | Nourished with Ruchika Chawla | @nourishedwithruchikachawla | Nutritionist | SMM, content strategy, reel production, website development | reel C3cf_qrPKwD | Website URL missing |
| 7 | 13 | Bullzfy | @bullzfy | not stated | Full stack¹ | profile link | |
| 8 | 14 | Elementum Education | @elementum.education | Education | Full stack¹ | reel DUNybRSEwqP | Handle read from phone mock-up |
| 9 | 15 | Syncfit | @syncfit.in | not stated | Full stack¹ + website development | reel C3VB4GjPmmv | Website URL missing |
| 10 | 16 | Neem & Clay | @neemandclay | not stated | Full stack¹ | reel DWgXerxo_F_ | |
| 11 | 17 | Cerise Clothing | @ceriseclothing.in | Clothing (from name) | Full stack¹ | reel DXEo9FWkWIT | |
| 12 | 18 | Misfits | @_misfits_official | Clothing brand | Full stack¹ | reel DLcxP3CzuH7 | |
| 13 | 19 | ALT.F Coworking | @alt.f_coworking | MNC coworking spaces | "Finance Software Development" | reel DLCFtw8pk2S | **On hold:** service and link conflict; imported as an unpublished draft, hidden without a database |
| 14 | 20 | Fourine Enterprise | @fourine.enterprise | Clothing brand | Full stack¹ | reel DH0pzjDoy1t | |
| 15 | 21 | Mojoji | @mojoji.in | Clothing brand | Full stack¹ | reel C22BpmVJtC- | |
| 16 | 22 | Faridabad Realty | @faridabadrealty | Real estate | Full stack¹ | reel DVWX5xhgUil | |
| 17 | 23 | Everyday Fitness Faridabad | @everyday_fitness_faridabad | Fitness | Full stack¹ | *(WoW&S reel reused)* | Correct reel link needed |
| 18 | 24 | Fitfuel Fitness Faridabad | @_fitfuel_fitness_faridabad | Fitness | Full stack¹ | *(WoW&S reel reused)* | Correct reel link needed |
| 19 | 25 | The Vault Fitness Combat | @thevaultfitnesscombat | Combat fitness | Full stack¹ | *(WoW&S reel reused)* | Correct reel link needed |

¹ "Full stack" means the PDF's standard list: social media management, performance marketing, Meta ads, content strategy,
brand shoots and reel production.

Pages 7–12 and 23–25 also print "Objective: build recall through premium daily content" and "Direction: clean visuals,
tight edits, restrained copy". They read as template copy. **Since 2026-11-14 the site does not show them** (see the owner decisions
below); they stay on file. Pages 18–22 print "Quiet visuals. Strong recall.", which is hidden the same way.

Not used: "FOLLOWERS: Public count to verify" (no counts are given, and none are shown), and Instagram tracking parameters
(`igsh=`), which were stripped.

## Review status (2026-10-29)

Resolved from the PDF itself:
- **Tama:** name corrected using the brand's logo and handle. The slug `tama-brewberry` is kept so URLs stay stable.
- **Bullzfy:** handle confirmed by the PDF's own link to `instagram.com/bullzfy`.

Withheld from the public site until confirmed (nothing guessed):
- **Handles only visible inside phone mock-ups** are hidden: Elementum Education, Syncfit, Neem & Clay, Cerise Clothing and
  the three fitness brands. The readings are kept in each record's internal note.
- **ALT.F Coworking:** not published, because its service claim conflicts with the linked work.
- **Omaxe Ltd:** held (2026-11-14) until public naming permission, the services Webly actually delivered, the agency relationship through which the work was delivered, and media rights are confirmed (owner decision OD-08). The record, slug, scope, handle, reel link and featured flag are all kept, so it can be restored. In a database that already holds the row it must also be unpublished in CRM → Portfolio.
- **Fitness brands:** no reel link is shown, because the PDF reuses another brand's link. Industry is limited to what the name
  states.
- **Bullzfy, Syncfit, Neem & Clay:** industry left blank, because the PDF does not state it.

Still for the owner to confirm, all visible in CRM → Portfolio as "To verify":
- naming permission for listed companies such as Omaxe, and for Omaxe also the services delivered, the agency relationship and media rights (held until then);
- the template objective and direction lines;
- website URLs for Nourished and Syncfit;
- correct reel links for the fitness brands.

**Existing local databases** that were seeded before these corrections keep the old values, because the import never
overwrites records. Edit those records in the CRM. A fresh database imports the corrected records.

## Owner decisions on the public portfolio (Phase 2, recorded 2026-11-14)

These were given by the owner in conversation. **An owner decision is not independent evidence.** The repository holds no client
permission, contract, invoice or media-rights document, and none was provided. Nothing below verifies that any work was delivered,
how it was commissioned, or who owns any linked content.

| ID | Decision | Status of the evidence | Effect on the public site |
|---|---|---|---|
| D1 | The "Client work" label is replaced by the neutral **"Portfolio project"** ("A project in Webly Tech's portfolio.") | Owner direction. The engagement type of each project (direct, through an agency, other) is **unknown** | New label everywhere the type shows; the story copy no longer says work was "delivered for the named brand" |
| D2 | Public **naming** of the 17 published brands is approved | **Owner assertion only.** No documents on file. This is **not** permission for logos, handles, Instagram links, reels or other media | Brand names stay public |
| D3 | All existing **service lists are retained exactly**, including "website development" for Nourished with Ruchika Chawla and Syncfit; no website URL or further claim is added | An owner decision, **not verification**. 14 projects share one identical five-item list from the PDF's "Full stack" shorthand, and summaries omit items on 15 of 17 | None: lists unchanged |
| D4 | **Typography and designed placeholders** only; no invented imagery, screenshots, results, testimonials, metrics, logos or reels; nothing implies ownership of third-party media | Owner direction. There is no media | The Work section shows "Project imagery is not published yet." |
| D5 | **All handles, Instagram links and reel buttons are hidden** until separately approved | Permission for handles and links is **not** documented | Hidden on every portfolio card, project page and project section. Company-level links are outside this restriction. The data stays on file |
| D6 | "Lead team" becomes **"Department"** | Owner direction | Project page sidebar label |
| D7 | Page-level wording fixed: results sentence, the `/work` intro and meta description (no "software projects"), the paid-ads filter text (no "Google") | Owner direction; wording refined | Four text changes |
| D8 | The **generic "Objective / Direction"** sections are removed until project-specific content is confirmed | Template copy, not project-specific | Hidden for the 12 published projects that had it; project-specific text, if added later, shows |
| D9 | **Admin-only** media approval, editing of published content, featuring, reordering and deleting approved media; members work on drafts | A future requirement. **Not implemented** and not authorised yet | None yet |
| D10 | **Omaxe Ltd and ALT.F Coworking stay held** | See their rows and the hold notes | Both return 404 |
| D11 | The database state of the Omaxe row is **not assumed**; a separate read-only audit is to be run | Unknown | None |

How it works: `toPublicProject()` in `src/content/projects.ts` returns the version of each project that may be shown, and
`getPortfolio()` applies it to both the code records and database rows. Handles and Instagram links are controlled by
`PORTFOLIO_VISIBILITY` (both off). Turning either on is a deliberate, reviewed code change after the owner approves. The projection also drops
each project's internal `source` and review note, which are for the team and could contain handles and Instagram addresses. The stored records, the
database and the CRM keep every field. The internal work type is still named `client`; only what the public sees changed.

## Concept work and capability showcases

**None identified.** The PDF does not label any project as speculative. The CRM supports both types and labels them
publicly when added.

## Missing assets (supply separately)

| Asset | Why it matters | How to add |
|---|---|---|
| Original reels and photos per brand (full resolution) | The site shows a typographic cover plus the Instagram link until approved media exists | CRM → Portfolio → project → Media, by upload or `/public` path |
| Brand approval for each image or video | Only approved media is published | The "Approved" checkbox per media item |
| Correct reel links for the 3 fitness brands | The PDF reuses one link | CRM → Portfolio → Instagram link |
| Website URLs for Nourished with Ruchika Chawla and Syncfit | Shows the website work | CRM → Portfolio → Website link |
| Webly Tech's own Instagram profile | Footer link | CRM → Settings |
| Logo files (W monogram) as SVG | Replace the CSS monogram in the header | Design asset |
| Any verified results (with source and period) | Results are shown only when verified | CRM → Portfolio → Verified results (admin) |
| 3D models for the studio | See `docs/STUDIO-ASSET-INVENTORY.md` | |

The PDF's photographs were **not** extracted. Some are probably Canva stock, which cannot be redistributed as standalone
files, and the rest belong to clients. Supply originals instead.
