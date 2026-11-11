import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { studio } from "@/components/studio/studio-store";

/**
 * Hover intent (W1 / WF-1). A pointer passing through a zone on its way to another one must not focus it;
 * focus is committed only when the pointer slows down or stops. Positions are CSS px, times are ms.
 */
beforeEach(() => {
  vi.useFakeTimers();
  studio.reset();
  studio.finishIntro(); // hover is ignored during the intro
});

afterEach(() => {
  studio.reset();
  vi.useRealTimers();
});

describe("studio hover intent", () => {
  it("focuses a department after the dwell when the pointer enters and rests", () => {
    studio.hoverEnter("growth");
    vi.advanceTimersByTime(159);
    expect(studio.get().focused).toBeNull();
    vi.advanceTimersByTime(2);
    expect(studio.get().focused).toBe("growth");
  });

  it("focuses when the pointer moves slowly over the zone", () => {
    studio.hoverEnter("content");
    studio.hoverMove("content", 700, 400, 0);
    studio.hoverMove("content", 705, 400, 20); // 0.25 px/ms
    studio.hoverMove("content", 710, 400, 40);
    vi.advanceTimersByTime(161);
    expect(studio.get().focused).toBe("content");
  });

  it("does not focus a zone the pointer is only passing through", () => {
    studio.hoverEnter("content");
    studio.hoverMove("content", 600, 400, 0);
    studio.hoverMove("content", 800, 400, 50); // 4 px/ms: fast
    vi.advanceTimersByTime(120);
    // Leaves Content for Growth before the restarted dwell can elapse.
    studio.hoverLeave();
    studio.hoverEnter("growth");
    vi.advanceTimersByTime(161);
    expect(studio.get().focused).toBe("growth");
  });

  it("restarts the dwell on every fast movement, so a long fast crossing never focuses", () => {
    studio.hoverEnter("content");
    let x = 500;
    let t = 0;
    studio.hoverMove("content", x, 400, t);
    for (let i = 0; i < 10; i++) {
      x += 120;
      t += 40; // 3 px/ms
      studio.hoverMove("content", x, 400, t);
      vi.advanceTimersByTime(40);
    }
    expect(studio.get().focused).toBeNull();
    // The pointer stops: focus follows one dwell later.
    vi.advanceTimersByTime(161);
    expect(studio.get().focused).toBe("content");
  });

  it("slow movement after fast movement still focuses one dwell after the last fast sample", () => {
    studio.hoverEnter("engineering");
    studio.hoverMove("engineering", 100, 400, 0);
    studio.hoverMove("engineering", 300, 400, 40); // fast, restarts dwell at t=40
    vi.advanceTimersByTime(100);
    studio.hoverMove("engineering", 302, 400, 140); // slow: dwell not restarted
    vi.advanceTimersByTime(61);
    expect(studio.get().focused).toBe("engineering");
  });

  it("ignores movement for a department that is not the pending one", () => {
    studio.hoverEnter("growth");
    studio.hoverMove("content", 0, 0, 0);
    studio.hoverMove("content", 900, 0, 10); // fast, but not for the pending department
    vi.advanceTimersByTime(161);
    expect(studio.get().focused).toBe("growth");
  });

  it("does not delay keyboard or tap focus", () => {
    studio.focus("content");
    expect(studio.get().focused).toBe("content");
  });

  it("keeps the leave delay: moving off every zone returns to the overview only after it", () => {
    studio.focus("engineering");
    studio.hoverLeave();
    vi.advanceTimersByTime(600);
    expect(studio.get().focused).toBe("engineering");
    vi.advanceTimersByTime(60);
    expect(studio.get().focused).toBeNull();
  });
});
