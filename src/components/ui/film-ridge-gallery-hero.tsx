"use client"

import Link from "next/link"
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"

/**
 * Film Ridge Gallery Hero
 * A dark gallery hero: a two-voice headline (a plain sans line over an italic serif
 * line) above a ridge of cards or photographs. The strip is endless and its cards stand
 * on a hill: the further a card is from the centre, the lower and slightly smaller it
 * sits, and the centre card is always on top. The strip glides on its own clock of
 * eased moves and holds (long slow glides, a quick double step, a hold, a swing back),
 * and it is yours to scrub: drag or swipe it with inertia, click a card to bring it to
 * the crown, or use the arrow keys. One glass CTA rests on the crown.
 */

export type RidgePhoto = {
  src?: string
  w: number
  h: number
  alt: string
  /** Optional custom card face rendered inside the ridge card when no `src` image is used. */
  render?: ReactNode
}

export type FilmRidgeGalleryHeroProps = {
  /** The plain sans line of the headline. */
  line1?: string
  /** The italic serif line of the headline. */
  line2?: string
  body?: string
  ctaLabel?: string
  ctaHref?: string
  /** Three faint labels across the top: left, centre, right. The right one is followed by the frame counter. */
  labels?: [string, string, string]
  photos?: RidgePhoto[]
  /** Play the strip's own clock of glides. */
  autoplay?: boolean
  height?: string | number
  className?: string
  /** Semantic heading level (use "h2" when embedded inside a page section). */
  headingAs?: "h1" | "h2"
  headingId?: string
}

const CSS =
  ".frg-root{position:relative;box-sizing:border-box;width:100%;overflow:hidden;container-type:size;background:var(--color-navy-900,#0c0908);color:var(--color-cream-50,#faf7f5);font-family:var(--font-sans,ui-sans-serif,system-ui,sans-serif);isolation:isolate;display:flex;flex-direction:column;-webkit-font-smoothing:antialiased}" +
  ".frg-root *{box-sizing:border-box}" +
  ".frg-root img{max-width:none;display:block}" +
  ".frg-top{flex:none;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:calc(var(--frg-u) * 22px) calc(var(--frg-gut) * 1px) 0;font-size:max(11px,calc(var(--frg-u) * 7.5px));line-height:1.2;color:rgba(250,247,245,.45);letter-spacing:.04em;white-space:nowrap;font-family:var(--font-mono,ui-monospace,monospace)}" +
  ".frg-top>span:first-child{justify-self:start}" +
  ".frg-top>span:last-child{justify-self:end;font-variant-numeric:tabular-nums}" +
  ".frg-copy{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:calc(var(--frg-u) * 16px) calc(var(--frg-gut) * 1px) calc(var(--frg-u) * 14px)}" +
  ".frg-h{margin:0;font-weight:700;font-family:var(--font-display,ui-sans-serif,system-ui,sans-serif);font-size:calc(var(--frg-hu) * 48px);line-height:.9;letter-spacing:-.03em;color:#fff}" +
  ".frg-l{display:block;overflow:hidden;padding:.06em .08em .16em;margin:-.06em -.08em -.16em}" +
  ".frg-l>span{display:block;transform:translateY(130%);transition:transform 1.1s cubic-bezier(.16,1,.3,1);transition-delay:var(--d,0s)}" +
  ".frg-l2{font-family:var(--font-display,ui-sans-serif,system-ui,sans-serif);font-style:italic;font-weight:500;letter-spacing:-.025em;margin-top:.04em;color:var(--color-electric-400,#fb923c)}" +
  ".frg-b{margin:calc(var(--frg-u) * 14px) 0 0;max-width:max(320px,calc(var(--frg-u) * 320px));font-size:max(13px,calc(var(--frg-u) * 8.2px));line-height:1.45;color:rgba(243,237,231,.68);opacity:0;transform:translateY(10px);transition:opacity .9s ease,transform 1s cubic-bezier(.16,1,.3,1);transition-delay:var(--d,0s)}" +
  ".frg-fade{opacity:0;transition:opacity 1.2s ease;transition-delay:var(--d,0s)}" +
  ".frg-root.is-in .frg-l>span{transform:none}" +
  ".frg-root.is-in .frg-b{opacity:1;transform:none}" +
  ".frg-root.is-in .frg-fade{opacity:1}" +
  ".frg-stage{position:relative;flex:none;height:calc(var(--frg-t) * 214px);cursor:grab;touch-action:pan-y;user-select:none;-webkit-user-select:none;outline:none}" +
  ".frg-stage.is-drag{cursor:grabbing}" +
  ".frg-stage:focus-visible .frg-cta{box-shadow:0 0 0 2px #0c0908,0 0 0 4px rgba(251,146,60,.85)}" +
  ".frg-card{position:absolute;left:0;top:0;transform-origin:50% 0;will-change:transform}" +
  ".frg-face{position:absolute;inset:0;overflow:hidden;border-radius:6px;border:1px solid rgba(251,146,60,.22);background:var(--color-navy-850,#14100d);box-shadow:0 calc(var(--frg-t) * 10px) calc(var(--frg-t) * 22px) calc(var(--frg-t) * -12px) rgba(0,0,0,.85);transition:transform .5s cubic-bezier(.2,.7,.2,1),filter .5s ease,border-color .35s ease}" +
  ".frg-face img{width:100%;height:100%;object-fit:cover;pointer-events:none;-webkit-user-drag:none}" +
  ".frg-card:hover .frg-face{transform:translateY(calc(var(--frg-t) * -5px));filter:brightness(1.08);border-color:rgba(251,146,60,.55)}" +
  ".frg-stage.is-drag .frg-card:hover .frg-face{transform:none;filter:none}" +
  ".frg-cta{position:absolute;left:50%;top:calc(var(--frg-t) * 136px);z-index:500;display:flex;align-items:center;justify-content:center;padding:0 calc(var(--frg-t) * 18px);height:calc(var(--frg-t) * 32px);border-radius:3px;color:#fff;text-decoration:none;font-size:max(12px,calc(var(--frg-u) * 11px));font-weight:600;letter-spacing:.08em;text-transform:uppercase;line-height:1;white-space:nowrap;background:rgba(249,115,22,.9);border:1px solid rgba(253,186,116,.55);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);box-shadow:0 0 0 1px rgba(251,146,60,.35),0 12px 32px -10px rgba(249,115,22,.8);opacity:0;translate:-50% 10px;transition:opacity 1s ease,translate 1.1s cubic-bezier(.16,1,.3,1),background .35s ease,border-color .35s ease;transition-delay:var(--d,0s)}" +
  ".frg-root.is-in .frg-cta{opacity:1;translate:-50% 0}" +
  ".frg-cta:hover{background:var(--color-electric-500,#f97316);border-color:rgba(255,255,255,.85);transition-delay:0s}" +
  ".frg-cta:focus-visible{outline:2px solid var(--color-electric-400,#fb923c);outline-offset:3px}" +
  ".frg-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}" +
  "@container (max-width:760px){.frg-top{grid-template-columns:1fr}.frg-top>span:not(:last-child){display:none}}" +
  "@container (max-aspect-ratio:4/5){.frg-copy{flex:none;margin-top:auto}.frg-stage{margin-bottom:auto}}" +
  "@media (prefers-reduced-motion:reduce){.frg-l>span,.frg-b,.frg-fade,.frg-cta,.frg-face{transition:none}}"

// #region ridge
/** Reference units: the source frame is 736 x 414; every size below is in those pixels. */
export const REF_W = 736
export const REF_H = 414
/** Card spacing along the strip. */
export const PITCH = 92
/** Each card covers about this square's area, whatever its aspect. */
export const CARD_SIDE = 118

export const easeInOutQuint = (t: number) => (t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2)
export const easeOutQuint = (t: number) => 1 - Math.pow(1 - t, 5)

/**
 * The strip's own clock is the reference's velocity curve, measured with optical flow
 * at 30 fps: [seconds, speed] keys, speed in relative units (the sign is the direction).
 * Between keys the speed eases along a cosine, so it never jumps. The opening is a
 * steady drift that gathers into two bursts; then a hold, a long cubic-like swing back,
 * a small residual slide, and a firm quint-like return before a final hold.
 */
export const VKEYS: [number, number][] = [
  [0, 0], [0.4, 0.48], [2.8, 0.44], [3.25, 1.23], [3.6, 2.52], [3.95, 2.04], [4.2, 1.09], [4.45, 0.34],
  [4.65, 3.06], [4.85, 3.75], [5.15, 2.04], [5.45, 0.45], [6.2, 0.25], [6.8, 0], [7, 0], [7.2, -0.13],
  [7.6, -0.45], [8, -0.72], [8.4, -1.52], [8.8, -2.71], [9.2, -3.9], [9.6, -4.24], [10, -3.14], [10.4, -2.12],
  [10.8, -1.27], [11.2, -0.72], [11.6, -0.36], [12, -0.12], [12.25, 0], [12.4, -0.37], [12.8, -0.23], [13.2, -0.15],
  [13.6, -0.05], [13.85, 0], [14, 0], [14.2, 0.24], [14.4, 0.51], [14.6, 0.95], [14.8, 2.21], [15.05, 3.47],
  [15.3, 1.9], [15.5, 1.25], [15.7, 0.95], [15.9, 0.5], [16.05, 0.2], [16.25, 0], [19, 0],
]
/**
 * How far each glide carries the strip, in cards. Positive speed moves the cards right,
 * so the crown's card index falls. They sum to zero: one cycle lands the strip exactly
 * where it began.
 */
export const GLIDES: [number, number, number][] = [
  [0, 7.0, -6.2],
  [7.0, 12.3, 8.55],
  [12.3, 13.95, 0.27],
  [13.95, 16.3, -2.62],
]
export const CYCLE = VKEYS[VKEYS.length - 1][0]
const STEP = 1 / 240
const TABLE: number[] = (() => {
  const speed = (t: number) => {
    let i = 0
    while (i < VKEYS.length - 2 && VKEYS[i + 1][0] <= t) i++
    const [t0, v0] = VKEYS[i]
    const [t1, v1] = VKEYS[i + 1]
    const k = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)))
    return v0 + (v1 - v0) * (0.5 - Math.cos(Math.PI * k) / 2)
  }
  const n = Math.round(CYCLE / STEP)
  const raw = [0]
  for (let i = 1; i <= n; i++) raw.push(raw[i - 1] + speed((i - 0.5) * STEP) * STEP)
  const out = raw.slice()
  for (const [a, b, by] of GLIDES) {
    const ia = Math.round(a / STEP)
    const ib = Math.round(b / STEP)
    const got = raw[ib] - raw[ia]
    const k = got === 0 ? 0 : by / got
    const base = out[ia]
    for (let i = ia + 1; i <= ib; i++) out[i] = base + (raw[i] - raw[ia]) * k
    for (let i = ib + 1; i <= n; i++) out[i] = out[ib]
  }
  return out
})()

/** Offset (in cards) of the scheduled strip, t seconds into the loop. */
export function scheduleAt(t: number): number {
  const u = ((t % CYCLE) + CYCLE) % CYCLE
  const f = u / STEP
  const i = Math.min(TABLE.length - 2, Math.floor(f))
  return TABLE[i] + (TABLE[i + 1] - TABLE[i]) * (f - i)
}

/** Wraps a card's distance from the crown (in cards) into [-n/2, n/2). */
export function wrap(d: number, n: number): number {
  return d - n * Math.floor(d / n + 0.5)
}

/** How far a card at |d| reference px from the centre sits below the crown, and its scale. */
export function hill(d: number): { drop: number; scale: number } {
  const a = Math.abs(d)
  const drop = 0.3 * a + 0.0068 * Math.max(0, a - 180) ** 2
  const scale = 1 - 0.09 * Math.min(1, a / 368)
  return { drop, scale }
}

/** A card's laid-out size in reference px: the same area for every aspect. */
export function cardSize(w: number, h: number): { w: number; h: number } {
  const ar = w / h
  return { w: CARD_SIDE * Math.sqrt(ar), h: CARD_SIDE / Math.sqrt(ar) }
}
// #endregion

type Layout = { W: number; H: number; u: number; hu: number; t: number; gut: number }

type Sim = {
  n: number
  born: number
  clock: number // seconds of the schedule played
  base: number // card index at the crown when the clock read 0
  pos: number
  vel: number // cards per second, after a release
  glide: null | { from: number; to: number; t0: number; dur: number }
  drag: null | { x0: number; p0: number; lastX: number; lastT: number; moved: boolean; id: number }
  idleUntil: number
  visible: boolean
  raf: number
  last: number
  shown: number
  written: string[]
}

function measure(W: number, H: number): Layout {
  const f = Math.min(1.85, Math.max(1, 1 + (900 - W) / 500))
  const t = Math.max(0.5, Math.min(H / REF_H, (W / REF_W) * f, 2.6))
  const u = Math.min(t, 2.3)
  const gut = Math.max(20, Math.round(W * 0.139))
  const hu = Math.min(u, (W - 2 * Math.max(20, W * 0.06)) / (48 * 7.4))
  return { W, H, u, hu, t, gut: W < 760 ? Math.max(20, Math.round(W * 0.06)) : gut }
}

export default function FilmRidgeGalleryHero({
  line1 = "What we",
  line2 = "build",
  body = "",
  ctaLabel = "Start a project",
  ctaHref = "/contact",
  labels = ["// services", "Digital Engineering", "Service"],
  photos = [],
  autoplay = true,
  height = "min(100svh, 820px)",
  className,
  headingAs = "h1",
  headingId,
}: FilmRidgeGalleryHeroProps) {
  const rootRef = useRef(null as HTMLDivElement | null)
  const stageRef = useRef(null as HTMLDivElement | null)
  const cardRefs = useRef([] as (HTMLDivElement | null)[])
  const counterRef = useRef(null as HTMLSpanElement | null)
  const sim = useRef(null as Sim | null)
  const [lay, setLay] = useState(null as Layout | null)
  const [inView, setInView] = useState(false)
  const n = photos.length

  useLayoutEffect(() => {
    const el = rootRef.current
    if (!el) return
    const apply = () => {
      const r = el.getBoundingClientRect()
      if (r.width <= 0 || r.height <= 0) return
      const next = measure(r.width, r.height)
      setLay((prev) => (prev && prev.W === next.W && prev.H === next.H ? prev : next))
    }
    apply()
    const ro = new ResizeObserver(apply)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const raf = requestAnimationFrame(() => setInView(true))
    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    const root = rootRef.current
    const stage = stageRef.current
    if (!root || !stage || !lay || !inView || n === 0) return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const T = lay.t
    const sizes = photos.map((p) => cardSize(p.w, p.h))
    const maxW = Math.max(...sizes.map((s) => s.w)) * T
    const half = lay.W / 2
    cardRefs.current.forEach((c, i) => {
      if (!c) return
      c.style.width = sizes[i].w * T + "px"
      c.style.height = sizes[i].h * T + "px"
    })

    if (!sim.current || sim.current.n !== n) {
      const mid = Math.floor(n / 2)
      sim.current = { n, born: performance.now(), clock: 0, base: mid, pos: mid, vel: 0, glide: null, drag: null, idleUntil: 0, visible: true, raf: 0, last: 0, shown: -1, written: [] }
    }
    const st = sim.current
    st.last = performance.now()
    st.shown = -1
    st.written = []
    st.drag = null

    const intro = (i: number, x: number, now: number) => {
      if (reduced) return 1
      const rank = Math.abs(x) / (PITCH * T)
      const t = (now - st.born - 250 - rank * 70) / 1150
      return easeOutQuint(Math.min(1, Math.max(0, t)))
    }

    const paint = (now: number) => {
      let crown = 0
      let best = Infinity
      for (let i = 0; i < n; i++) {
        const c = cardRefs.current[i]
        if (!c) continue
        const d = wrap(i - st.pos, n)
        const x = d * PITCH * T
        if (Math.abs(x) < best) {
          best = Math.abs(x)
          crown = i
        }
        const { drop, scale } = hill(x / T)
        const w = sizes[i].w * T
        const k = intro(i, x, now)
        const y = drop * T + (1 - k) * (lay.H * 0.62)
        const tx = half + x - w / 2
        const off = Math.abs(x) > half + maxW
        const tf = "translate3d(" + tx.toFixed(2) + "px," + y.toFixed(2) + "px,0) scale(" + scale.toFixed(4) + ")"
        const z = String(400 - Math.round(Math.abs(d) * 10))
        const key = tf + z + (off ? "h" : "")
        if (st.written[i] !== key) {
          st.written[i] = key
          c.style.transform = tf
          c.style.zIndex = z
          c.style.opacity = off ? "0" : "1"
        }
      }
      if (crown !== st.shown && counterRef.current) {
        st.shown = crown
        counterRef.current.textContent = String(crown + 1).padStart(2, "0") + " / " + String(n).padStart(2, "0")
      }
    }

    const tick = () => {
      st.raf = 0
      if (!st.visible || document.visibilityState !== "visible") return
      const now = performance.now()
      const dt = Math.min(0.05, Math.max(0, (now - st.last) / 1000))
      st.last = now
      const introDone = now - st.born > 1500
      if (st.drag) {
        // pos is written by the pointer
      } else if (st.glide) {
        const g = st.glide
        const p = Math.min(1, Math.max(0, (now - g.t0) / (g.dur * 1000)))
        st.pos = g.from + (g.to - g.from) * easeInOutQuint(p)
        if (p >= 1) {
          st.glide = null
          st.idleUntil = now + 2600
        }
      } else if (Math.abs(st.vel) > 0.04) {
        st.pos += st.vel * dt
        st.vel *= Math.exp(-dt / 0.42)
        if (Math.abs(st.vel) <= 0.04) {
          const to = Math.round(st.pos)
          st.glide = { from: st.pos, to, t0: now, dur: 0.55 + Math.min(0.5, Math.abs(to - st.pos)) }
          st.vel = 0
        }
      } else if (autoplay && !reduced && introDone && now > st.idleUntil && st.visible) {
        if (st.clock === 0 && st.base !== st.pos) st.base = st.pos
        st.clock += dt
        st.pos = st.base + scheduleAt(st.clock)
      }
      paint(now)
      st.raf = requestAnimationFrame(tick)
    }

    const handBack = (now: number) => {
      st.clock = 0
      st.base = st.pos
      st.idleUntil = now + 2600
    }

    const cardAt = (target: EventTarget | null) => {
      const el = (target as HTMLElement | null)?.closest?.("[data-frg-i]") as HTMLElement | null
      return el ? Number(el.dataset.frgI) : -1
    }

    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest(".frg-cta")) return
      if (e.button !== 0) return
      st.glide = null
      st.vel = 0
      st.drag = { x0: e.clientX, p0: st.pos, lastX: e.clientX, lastT: performance.now(), moved: false, id: e.pointerId }
    }
    const onMove = (e: PointerEvent) => {
      const d = st.drag
      if (!d || e.pointerId !== d.id) return
      const dx = e.clientX - d.x0
      if (!d.moved && Math.abs(dx) > 5) {
        d.moved = true
        stage.classList.add("is-drag")
        try {
          stage.setPointerCapture(e.pointerId)
        } catch {
          /* synthetic pointers have nothing to capture */
        }
      }
      if (!d.moved) return
      const now = performance.now()
      const step = (e.clientX - d.lastX) / (PITCH * T)
      const ddt = Math.max(0.008, (now - d.lastT) / 1000)
      st.vel = st.vel * 0.6 + (-step / ddt) * 0.4
      d.lastX = e.clientX
      d.lastT = now
      st.pos = d.p0 - dx / (PITCH * T)
    }
    const onUp = (e: PointerEvent) => {
      const d = st.drag
      if (!d || e.pointerId !== d.id) return
      st.drag = null
      stage.classList.remove("is-drag")
      const now = performance.now()
      if (d.moved) {
        if (reduced || now - d.lastT > 90) st.vel = 0
        st.vel = Math.max(-14, Math.min(14, st.vel))
        if (Math.abs(st.vel) <= 0.04) {
          const to = Math.round(st.pos)
          st.glide = { from: st.pos, to, t0: now, dur: reduced ? 0.001 : 0.6 }
        }
      } else {
        const i = cardAt(e.target)
        if (i >= 0) {
          const to = st.pos + wrap(i - st.pos, n)
          st.glide = { from: st.pos, to, t0: now, dur: reduced ? 0.001 : 0.9 + Math.min(0.6, Math.abs(to - st.pos) * 0.12) }
        }
      }
      handBack(now)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
      e.preventDefault()
      const now = performance.now()
      const from = st.glide ? st.glide.to : st.pos
      const to = Math.round(from) + (e.key === "ArrowRight" ? 1 : -1)
      st.vel = 0
      st.glide = { from: st.pos, to, t0: now, dur: reduced ? 0.001 : 0.7 }
      handBack(now)
    }
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      st.glide = null
      st.pos += e.deltaX / (PITCH * T)
      st.vel = 0
      const now = performance.now()
      st.glide = { from: st.pos, to: Math.round(st.pos), t0: now + 140, dur: 0.6 }
      handBack(now)
    }

    stage.addEventListener("pointerdown", onDown)
    stage.addEventListener("pointermove", onMove)
    stage.addEventListener("pointerup", onUp)
    stage.addEventListener("pointercancel", onUp)
    stage.addEventListener("keydown", onKey)
    stage.addEventListener("wheel", onWheel, { passive: false })
    const wake = () => {
      st.last = performance.now()
      if (!st.raf && st.visible && document.visibilityState === "visible") {
        st.raf = requestAnimationFrame(tick)
      }
    }
    const io = new IntersectionObserver(([en]) => {
      st.visible = en.isIntersecting
      if (st.visible) wake()
    })
    io.observe(root)
    document.addEventListener("visibilitychange", wake)
    st.raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(st.raf)
      io.disconnect()
      document.removeEventListener("visibilitychange", wake)
      stage.removeEventListener("pointerdown", onDown)
      stage.removeEventListener("pointermove", onMove)
      stage.removeEventListener("pointerup", onUp)
      stage.removeEventListener("pointercancel", onUp)
      stage.removeEventListener("keydown", onKey)
      stage.removeEventListener("wheel", onWheel)
    }
  }, [lay, inView, n, photos, autoplay])

  const vars = lay
    ? ({ "--frg-u": lay.u, "--frg-hu": lay.hu, "--frg-t": lay.t, "--frg-gut": lay.gut } as CSSProperties)
    : ({ "--frg-u": 1, "--frg-hu": 1, "--frg-t": 1, "--frg-gut": 100, visibility: "hidden" } as CSSProperties)

  const HeadingTag = headingAs
  const isInternal = ctaHref.startsWith("/")

  return (
    <section
      ref={rootRef}
      className={"frg-root" + (inView ? " is-in" : "") + (className ? " " + className : "")}
      style={{ height, ...vars }}
      aria-labelledby={headingId}
      aria-label={headingId ? undefined : line1 + " " + line2}
    >
      <style>{CSS}</style>
      <div className="frg-top" aria-hidden="true">
        <span className="frg-fade" style={{ "--d": "0.1s" } as CSSProperties}>{labels[0]}</span>
        <span className="frg-fade" style={{ "--d": "0.2s" } as CSSProperties}>{labels[1]}</span>
        <span className="frg-fade" style={{ "--d": "0.3s" } as CSSProperties}>
          {labels[2]} <span ref={counterRef}>{"01 / " + String(n).padStart(2, "0")}</span>
        </span>
      </div>
      <div className="frg-copy">
        <HeadingTag id={headingId} className="frg-h">
          <span className="frg-l">
            <span style={{ "--d": "0.15s" } as CSSProperties}>{line1}</span>
          </span>
          <span className="frg-l frg-l2">
            <span style={{ "--d": "0.32s" } as CSSProperties}>{line2}</span>
          </span>
        </HeadingTag>
        {body && (
          <p className="frg-b" style={{ "--d": "0.55s" } as CSSProperties}>
            {body}
          </p>
        )}
      </div>
      <div
        ref={stageRef}
        className="frg-stage"
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
        aria-label="Services strip. Drag, or use the left and right arrow keys, to move it."
      >
        {photos.map((p, i) => (
          <div
            key={(p.src ?? p.alt) + "-" + i}
            ref={(el) => {
              cardRefs.current[i] = el
            }}
            className="frg-card"
            data-frg-i={i}
            style={{ transform: "translate3d(-9999px,0,0)" }}
          >
            <div className="frg-face" aria-label={p.alt}>
              {p.src ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={p.src} alt={p.alt} width={p.w} height={p.h} loading="eager" decoding="async" draggable={false} />
              ) : (
                p.render
              )}
            </div>
          </div>
        ))}
        {isInternal ? (
          <Link className="frg-cta" href={ctaHref} style={{ "--d": "0.85s" } as CSSProperties}>
            {ctaLabel}
          </Link>
        ) : (
          <a className="frg-cta" href={ctaHref} style={{ "--d": "0.85s" } as CSSProperties}>
            {ctaLabel}
          </a>
        )}
      </div>
    </section>
  )
}
