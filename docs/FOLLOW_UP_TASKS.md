# Follow-up tasks (separate from the Work page storytelling milestone)

Found while verifying B1 to B3 (2026-11-12). None of these were introduced by the story engine or the `/work` introduction:
Lighthouse reports the same failures on `/work` with and without them. Nothing below has been fixed yet. Evidence comes from
Lighthouse 12.8.2 runs of the production build (3 runs per form factor, simulated throttling) and is repeatable.

## 1. Portfolio filter count label contrast (accessibility)

- **Where:** `src/components/work/PortfolioGrid.tsx`, the count next to each filter button:
  `<span class="font-mono text-[0.7rem] text-cream-100/40">` (inactive state).
- **Measured:** contrast 3.48:1 (foreground `#68696d` on `#0a0f1e`, 11.2 px, normal weight). WCAG AA needs 4.5:1. Three
  elements are flagged on `/work`.
- **Check also:** the active-state count (`text-navy-900/60` on white) was not flagged, but confirm it after any change.
- **Acceptance:** Lighthouse `color-contrast` passes for `#projects`, at 4.5:1 or better, without changing the filter layout.
- **Not in scope of this item:** the footer instances below, listed so they are not lost.

  | Element | Contrast | Colours |
  |---|---|---|
  | Footer `p.eyebrow.text-cream-100/45` (3 items), a footer `<p>`, footer links to `/privacy` and `/contact` | 4.05:1 | `#717172` on `#060a15` |

  These are the same kind of issue (low-opacity cream text) in the shared footer, so they probably appear on every page (only `/work` was measured). A shared
  token fix would likely clear both lists.

## 2. Header logo accessible label mismatch (accessibility)

- **Where:** `src/components/layout/SiteHeader.tsx`, the home link: `aria-label="Webly Tech home"` containing an
  `aria-hidden` "W" monogram and the visible text "Webly <span>Tech</span>".
- **Measured:** Lighthouse `label-content-name-mismatch` fails: "Text inside the element is not included in the accessible
  name". On `/work` the accessibility score is 96 because of this and the contrast items above.
- **Likely cause (not yet confirmed):** the checker still counts the hidden "W" monogram as visible text, or reads
  "Webly" and "Tech" without the space that separates them, so the visible text does not appear in the label.
- **Acceptance:** `label-content-name-mismatch` passes and the link's accessible name still tells a screen-reader user it
  goes home. Verify with Lighthouse and with the accessibility tree, not by inspection alone.

## 3. `/work` mobile LCP (performance, measure first)

- **Measured:** mobile LCP 3.1 to 3.3 s (performance 88 to 93; desktop is 100 with LCP under 0.75 s). The same with and
  without the story: median 3.14 s before, 3.31 s after, inside run-to-run noise. First contentful paint is 1.2 s.
- **LCP element:** the intro paragraph in the page header
  (`main#main > header > div > div.text-lead-copy`, "18 brands across real estate, wellness…"). It is text, not an image.
- **Breakdown (observed trace):** time to first byte 23 ms, element render delay 264 ms. The 3 s in the simulated score
  therefore comes from the throttled network and CPU model (RTT 150 ms, 1.6 Mbps, 4x CPU slowdown), not from a slow
  server or a late-discovered image.
- **Open question for the investigation:** why the paragraph is a later LCP candidate than the first paint. Candidates to
  measure, not assume: the web font swap re-rendering the paragraph, render-blocking CSS and chunks, hydration work before
  the final paint.
- **Rules for the task:** do not change image loading or fonts until the LCP element and the cause are measured. Compare
  against the current numbers above, use 3 runs, and check that desktop stays at 100.
