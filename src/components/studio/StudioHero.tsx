"use client";

import { motion } from "framer-motion";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Component, useCallback, useEffect, useState, type ReactNode } from "react";
import { departmentById, departments, type DepartmentId } from "@/content/departments";
import { track } from "@/lib/analytics";
import { usePreferences } from "@/lib/preferences";
import { detectStudioMode } from "@/lib/webgl";
import { Arrow, Button, LinkButton } from "@/components/ui/button";
import { DepartmentPanel } from "./overlay/DepartmentPanel";
import { DepartmentSwitcher } from "./overlay/DepartmentSwitcher";
import { IntroOverlay } from "./overlay/IntroOverlay";
import { Viewfinder } from "./overlay/Viewfinder";
import { DepartmentArt } from "./DepartmentArt";
import { LoadingScreen } from "./overlay/LoadingScreen";
import { StudioFallback, type FallbackReason } from "./StudioFallback";
import { studio, useStudio } from "./studio-store";
import { useStudioSoundscape } from "./useStudioSoundscape";

// The 3D scene is client-only and code-split so it never blocks first paint.
const StudioCanvas = dynamic(() => import("./scene/StudioCanvas"), { ssr: false });

type Mode = "pending" | "full" | "lite";
type LiteReason = FallbackReason;

class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function StudioHero() {
  const router = useRouter();
  const { reducedMotion } = usePreferences();
  const phase = useStudio((s) => s.phase);
  const focused = useStudio((s) => s.focused);
  const focusSeq = useStudio((s) => s.focusSeq);
  const locked = useStudio((s) => s.locked);
  const lockSeq = useStudio((s) => s.lockSeq);
  const introStage = useStudio((s) => s.introStage);
  useStudioSoundscape();

  const [mode, setMode] = useState<Mode>("pending");
  const [liteReason, setLiteReason] = useState<LiteReason>("small-screen");
  const [canvasReady, setCanvasReady] = useState(false);

  useEffect(() => {
    const result = detectStudioMode();
    /* eslint-disable react-hooks/set-state-in-effect -- one-time capability detection after mount */
    setMode(result.mode);
    if (result.mode === "lite") {
      setLiteReason(result.reason === "no-webgl" ? "no-webgl" : "small-screen");
      studio.finishIntro();
    }
    /* eslint-enable react-hooks/set-state-in-effect */
    return () => studio.clear();
  }, []);

  const fallBack = useCallback((reason: LiteReason) => {
    setLiteReason(reason);
    setMode("lite");
    studio.finishIntro();
  }, []);

  const introPlaying = mode === "full" && phase === "intro" && !reducedMotion;

  // Hero copy arrives on the intro timeline's "reveal" beat, or at once when skipped / not playing.
  const copyVisible = !introPlaying || introStage === "reveal" || introStage === "done";

  const onEnter = useCallback(
    (id: DepartmentId) => {
      track("studio_department_enter", { department: id, via: "scene" });
      router.push(departmentById(id).href);
    },
    [router],
  );

  // Prefetch department routes only after the studio is ready (or in lite mode) so it never competes with initial load.
  useEffect(() => {
    if (!canvasReady && mode !== "lite") return;
    ["/services/digital-engineering", "/services/content-studio", "/services/growth-lab", "/contact"].forEach((href) =>
      router.prefetch(href),
    );
  }, [router, canvasReady, mode]);

  const explore = () => {
    track("cta_click", { cta: "explore_studio" });
    if (mode === "full") {
      studio.focus("engineering");
    } else {
      document.getElementById("studio")?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
    }
  };

  return (
    <>
      <section aria-labelledby="hero-title" data-studio-mode={mode} data-intro-stage={introStage} data-focused={focused ?? ""} data-locked={locked ?? ""} className="relative h-svh min-h-155 w-full overflow-hidden bg-navy-950">
        {/* Backdrop: poster until the scene's first frame is ready */}
        <div
          aria-hidden
          className={`absolute inset-0 transition-opacity duration-1000 ${mode === "full" && canvasReady ? "opacity-0" : "opacity-100"}`}
          style={{
            background:
              "radial-gradient(60% 50% at 20% 35%, rgba(249,115,22,0.26), transparent 70%), radial-gradient(40% 40% at 55% 40%, rgba(251,146,60,0.16), transparent 70%), radial-gradient(45% 45% at 85% 35%, rgba(253,186,116,0.14), transparent 70%), #070504",
          }}
        />
        {mode === "lite" && (
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 grid h-[68%] grid-cols-3 opacity-60 mask-[linear-gradient(to_bottom,black_40%,transparent)]"
          >
            {departments.map((d) => (
              <DepartmentArt key={d.id} id={d.id} cover className="h-full w-full" />
            ))}
          </div>
        )}
        {mode === "full" && (
          <div className={`absolute inset-0 transition-opacity duration-1000 ${canvasReady ? "opacity-100" : "opacity-0"}`}>
            <SceneBoundary onError={() => fallBack("error")}>
              <StudioCanvas
                reducedMotion={reducedMotion}
                onEnter={onEnter}
                onReady={() => setCanvasReady(true)}
                onContextLost={() => fallBack("error")}
              />
            </SceneBoundary>
          </div>
        )}
        {mode !== "lite" && <LoadingScreen visible={!canvasReady} onUseLite={() => fallBack("chosen")} />}

        {/* Legibility vignette */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, rgba(6,10,21,0.92) 0%, rgba(6,10,21,0.35) 32%, transparent 55%), linear-gradient(to bottom, rgba(6,10,21,0.92) 0%, rgba(6,10,21,0.55) 12%, transparent 26%)",
          }}
        />

        {mode === "full" && (
          <>
            <Viewfinder focused={focused} locked={!!focused && locked === focused} focusSeq={focusSeq} lockSeq={lockSeq} visible={canvasReady && !introPlaying} />
            <IntroOverlay playing={introPlaying && canvasReady} stage={introStage} />
            <DepartmentPanel focused={focused} />
          </>
        )}

        {/* Readability scrim: a soft pool of shadow behind the copy, so text never fights the monitors. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(60% 55% at 18% 82%, rgba(6,10,21,0.78), rgba(6,10,21,0.35) 55%, transparent 80%)" }}
        />

        {/* Hero copy */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0">
          <div className="container-studio pb-6 sm:pb-8">
            <motion.div
              initial={false}
              animate={{ opacity: copyVisible && !focused ? 1 : 0, y: copyVisible ? 0 : 16 }}
              transition={{ duration: reducedMotion ? 0 : 0.8, ease: [0.22, 1, 0.36, 1] }}
              // With the 3D canvas behind it the copy must not capture pointers (it would block the department hit zones);
              // only the buttons below do. Without a canvas (lite mode) the whole block is interactive as before.
              className={`max-w-3xl ${copyVisible && !focused && mode !== "full" ? "pointer-events-auto" : ""}`}
              aria-hidden={focused ? true : undefined}
            >
              <p className="eyebrow text-electric-300">Webly Tech · Digital Studio</p>
              <h1 id="hero-title" className="heading-display-xl mt-3 max-sm:text-[clamp(2.25rem,9.5vw,3rem)] sm:mt-4">
                We build what <br className="hidden sm:block" />
                moves business.
              </h1>
              <p className="mt-3 max-w-xl text-sm text-cream-100/75 sm:mt-5 sm:text-lg">
                Digital products. Content that connects. Growth that converts.
              </p>
              <div className={`mt-5 flex w-fit flex-wrap gap-3 sm:mt-7 ${copyVisible && !focused ? "pointer-events-auto" : ""}`}>
                <Button variant="secondary" onClick={explore} tabIndex={focused ? -1 : 0}>
                  Explore the studio
                </Button>
                <LinkButton href="/contact" onClick={() => track("cta_click", { cta: "start_project_hero" })} tabIndex={focused ? -1 : 0}>
                  Start a project <Arrow />
                </LinkButton>
              </div>
            </motion.div>

            {/* Reserved while capability detection runs (md+ only, where the 3D studio is expected),
                so the bottom-anchored hero copy never jumps when the switcher appears. */}
            {mode === "pending" && (
              <div aria-hidden className="invisible mt-6 hidden md:block">
                <div className="h-18" />
                <p className="mt-2 text-[0.7rem]">&nbsp;</p>
              </div>
            )}
            {mode === "full" && (
              <div className={`mt-6 transition-opacity duration-700 ${copyVisible ? "opacity-100" : "opacity-0"}`}>
                <DepartmentSwitcher focused={focused} />
                <p className="mt-2 hidden text-[0.7rem] text-cream-100/45 sm:block">
                  Hover a department to focus it, click to enter. Keyboard: Tab to a department, arrows to move, Enter to open, Esc for overview.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {mode === "lite" && <StudioFallback reason={liteReason} />}
    </>
  );
}
