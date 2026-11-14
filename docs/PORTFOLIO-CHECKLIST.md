# Portfolio launch checklist

Created in W1 to resolve a dangling reference (`docs/PRODUCTION-READINESS.md` and `docs/PROGRESS.md` mention this file,
which did not exist). It restates, as tick-boxes, what **`docs/PORTFOLIO_INVENTORY.md`** already records as outstanding.
It adds no client facts: nothing here may be filled in by guessing. The source is the owner's portfolio PDF and the
owner's own approvals.

**Current state (verified in this repository):** 19 client-work records in `src/content/projects.ts`, all derived from the
PDF; **0 media items are approved**, so every project shows a typographic cover; two records (ALT.F Coworking and Omaxe Ltd) are held back
and not shown publicly. Portfolio rules (never invent clients, results or media; show media only when approved; show
results only with a verification source and period) are in `CLAUDE.md` and enforced by `tests/portfolio.test.ts`.

## Per project (all 19)

For each brand, the owner confirms:
- [ ] The brand may be named publicly (permission). Listed companies such as Omaxe need explicit confirmation.
- [ ] The industry is stated correctly (blank for Bullzfy, Syncfit and Neem & Clay in the PDF).
- [ ] The Instagram handle is correct (handles read only from phone mock-ups are hidden until confirmed: Elementum Education, Syncfit, Neem & Clay, Cerise Clothing, Everyday Fitness, Fitfuel, The Vault). **Since 2026-11-14 every handle is hidden on the public site until the owner separately approves it.**
- [ ] The Instagram or reel link points at that brand's own work, and the owner has approved showing it. **All project Instagram links and reel buttons are hidden until then** (`PORTFOLIO_VISIBILITY` in `src/content/projects.ts`).
- [ ] Any website link is supplied where the work includes a website (Nourished with Ruchika Chawla and Syncfit have none in the PDF).
- [ ] Project-specific direction text is supplied. The generic "Objective" and "Direction" lines (template copy printed on several PDF pages) are **hidden** on the public site until then.
- [ ] Each image or video is supplied at full resolution and marked **approved** by the brand. Nothing is extracted from the PDF.
- [ ] Any result shown has a verification source and period.

## Known inconsistencies in the PDF (do not guess; owner to resolve)

- [ ] **Everyday Fitness Faridabad, Fitfuel Fitness Faridabad, The Vault Fitness Combat:** the PDF reuses the World of Wellness & Skin reel link. Supply each brand's own link.
- [ ] **ALT.F Coworking:** the service "Finance Software Development" conflicts with the linked reel. Confirm the actual scope, then publish.
- [ ] **Omaxe Ltd (held):** confirm public naming permission, the services Webly actually delivered, the agency relationship (the work must not be shown as a direct engagement unless that is true), the ownership and producer of the linked reel, and media rights. Then remove the `hold` in `src/content/projects.ts` (and press Publish in CRM → Portfolio if a database holds the row). A database row that already exists is NOT changed by the code hold: unpublish it in CRM → Portfolio.
- [ ] **Contact details:** decided (OD-02, OD-03): `contact@weblytech.in`, primary +91 80767 53004, secondary +91 93110 84846, Mon–Sat 10 AM–7 PM IST. Still to verify: the mailbox receives mail, Resend verifies `weblytech.in`, and CRM → Settings holds the same values in any seeded database.

## Site-level portfolio items

- [ ] Webly Tech's own Instagram profile (CRM, Settings).
- [ ] The W monogram as an SVG, to replace the CSS monogram in the header.
- [ ] Re-check the public `/work` page after every change in CRM, Portfolio.

Status of each item is tracked in the roadmap (`docs/COMBINED_WEBSITE_CRM_EXECUTION_ROADMAP.md`, items WI-3, WI-4, WI-5) and
website criterion P7.
