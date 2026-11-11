import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PreferencesProvider } from "@/lib/preferences";
import { HorizontalStory, type StoryScene } from "@/components/story/HorizontalStory";

/**
 * Server render of the horizontal storytelling engine: this is exactly the HTML a visitor gets without JavaScript
 * (and before hydration). It must contain every scene, in order, with semantic structure and no animation state.
 * Browser behaviour (pinning, snapping, keyboard, reduced motion) is checked separately in a real browser.
 */
vi.mock("@/components/story/story.css", () => ({}));

const scenes: StoryScene[] = [
  { id: "one", label: "First scene", content: createElement("h2", null, "Alpha heading") },
  { id: "two", label: "Second scene", content: createElement("h2", null, "Beta heading") },
  { id: "three", label: "Third scene", content: createElement("p", null, "Gamma body") },
];

function render(extra: Partial<Parameters<typeof HorizontalStory>[0]> = {}) {
  return renderToStaticMarkup(createElement(PreferencesProvider, null, createElement(HorizontalStory, { label: "Example story", scenes, ...extra })));
}

describe("HorizontalStory server render", () => {
  it("renders every scene, in order, as a named section with its content", () => {
    const html = render();
    const positions = ["Alpha heading", "Beta heading", "Gamma body"].map((t) => html.indexOf(t));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    for (const s of scenes) {
      expect(html).toContain(`id="${s.id}"`);
      expect(html).toContain(`aria-label="${s.label}"`);
    }
    expect((html.match(/<section /g) ?? []).length).toBe(scenes.length);
  });

  it("names the whole story as a group", () => {
    expect(render()).toMatch(/role="group"[^>]*aria-label="Example story"|aria-label="Example story"[^>]*role="group"/);
  });

  it("starts in the stacked presentation: not pinned, not enhanced, not marked reduced", () => {
    const html = render();
    expect(html).not.toContain("data-pinned");
    expect(html).not.toContain("data-enhanced");
    expect(html).not.toContain("data-reduced");
    // No inline transform or animation state is serialised.
    expect(html).not.toContain("translate3d");
    expect(html).not.toContain("scaleX");
    // The scroller is not made a tab stop until it actually scrolls.
    expect(html).not.toContain("tabindex");
  });

  it("exposes the scene count to CSS and marks the first scene active", () => {
    const html = render();
    expect(html).toContain("--story-scenes:3");
    expect(html).toMatch(/id="one"[^>]*data-active="true"/);
    expect(html).not.toMatch(/id="two"[^>]*data-active/);
  });

  it("renders accessible controls with names: previous, next, progress, markers", () => {
    const html = render();
    expect(html).toContain('aria-label="Story navigation"');
    expect(html).toContain('aria-label="Previous scene"');
    expect(html).toContain('aria-label="Next scene"');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuemin="1"');
    expect(html).toContain('aria-valuemax="3"');
    expect(html).toContain('aria-valuenow="1"');
    expect(html).toContain('aria-label="Go to First scene"');
    expect(html).toContain('aria-label="Go to Third scene"');
    expect(html).toContain("Scene 1 of 3: First scene");
    // At the start the previous button is disabled; next is not.
    expect(html).toMatch(/aria-label="Previous scene" disabled|disabled=""[^>]*aria-label="Previous scene"/);
    expect(html).not.toMatch(/aria-label="Next scene"[^>]*disabled/);
  });

  it("marks only the first marker as the current step", () => {
    const html = render();
    expect((html.match(/aria-current="step"/g) ?? []).length).toBe(1);
  });

  it("takes every string from props, with no built-in page copy", () => {
    const html = render({
      labels: { navigation: "Navegación", previous: "Anterior", next: "Siguiente", progress: "Progreso", status: "Escena {current} de {total}: {scene}", goTo: "Ir a {scene}" },
    });
    expect(html).toContain('aria-label="Navegación"');
    expect(html).toContain('aria-label="Anterior"');
    expect(html).toContain('aria-label="Siguiente"');
    expect(html).toContain('aria-label="Ir a Second scene"');
    expect(html).toContain("Escena 1 de 3: First scene");
    expect(html).not.toContain("Story navigation");
  });

  it("renders an optional skip link first, with a consumer-supplied destination", () => {
    const html = render({ skipLink: { href: "#after", label: "Skip the story" } });
    expect(html).toContain('href="#after"');
    expect(html.indexOf("Skip the story")).toBeLessThan(html.indexOf("Alpha heading"));
    expect(render()).not.toContain("story__skip");
  });

  it("handles a single scene", () => {
    const html = render({ scenes: [scenes[0]] });
    expect(html).toContain("--story-scenes:1");
    expect(html).toContain('aria-valuemax="1"');
    expect(html).toContain("Scene 1 of 1: First scene");
    // Both directions disabled: there is nowhere to go.
    expect((html.match(/disabled=""/g) ?? []).length).toBe(2);
  });

  it("renders nothing for an empty scene list", () => {
    expect(render({ scenes: [] })).toBe("");
  });

  it("contains no project, department or page-specific copy or destinations", () => {
    const html = render();
    expect(html).not.toMatch(/\/work|\/about|\/contact|\/services|portfolio|Digital Engineering|Content Studio|Growth Lab/i);
  });
});
