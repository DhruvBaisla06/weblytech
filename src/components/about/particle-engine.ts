/**
 * Particle-headline engine (2D canvas). Loaded on demand by ParticleHeadline, after first paint and only when the block
 * is near the viewport, so none of it is in the page's initial JavaScript.
 *
 * Cost control: particle count is capped (lower on phones), device-pixel-ratio is capped, the loop stops when the field
 * has settled and when the block is off-screen, and restarts only on pointer movement or resize.
 */
export type Line = { text: string; accent?: boolean };

const WHITE = "#ffffff";
const BLUE = "#5b8cf6";

export function runParticles({
  host,
  canvas,
  heading,
  lines,
}: {
  host: HTMLElement;
  canvas: HTMLCanvasElement;
  heading: HTMLElement;
  lines: Line[];
}): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  let raf = 0;
  let disposed = false;
  let onScreen = false;
  let dpr = 1;
  let w = 0;
  let h = 0;
  let startedAt = 0;
  let lastPointerAt = -1e9;
  let px = -1e4;
  let py = -1e4;
  let n = 0;
  let x = new Float32Array(0);
  let y = new Float32Array(0);
  let tx = new Float32Array(0);
  let ty = new Float32Array(0);
  let vx = new Float32Array(0);
  let vy = new Float32Array(0);
  let tone = new Uint8Array(0);
  let size = 1.6;

  const build = () => {
    const rect = host.getBoundingClientRect();
    w = Math.max(1, Math.round(rect.width));
    h = Math.max(1, Math.round(rect.height));
    // Phones render at most 1.5x: the particles are 2 px dots, so the extra resolution costs fill-rate and shows nothing.
    dpr = Math.min(window.devicePixelRatio || 1, w < 640 ? 1.5 : 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);

    // Rasterise the headline offscreen in the page's real display font, then sample it into particle targets.
    const off = document.createElement("canvas");
    off.width = w;
    off.height = h;
    const o = off.getContext("2d", { willReadFrequently: true });
    if (!o) return;
    const family = getComputedStyle(heading).fontFamily;
    const longest = lines.reduce((a, l) => (l.text.length > a.length ? l.text : a), "");
    let fs = Math.min(h / (lines.length * 1.12), 160);
    o.font = `600 ${fs}px ${family}`;
    const measured = o.measureText(longest).width;
    if (measured > w * 0.94) fs *= (w * 0.94) / measured;
    o.font = `600 ${fs}px ${family}`;
    o.textAlign = "center";
    o.textBaseline = "middle";
    const lineH = fs * 1.12;
    const top = (h - lineH * lines.length) / 2 + lineH / 2;
    // Accent lines use the blue channel only, so a single sampling pass tells the two tones apart.
    lines.forEach((l, i) => {
      o.fillStyle = l.accent ? "#0000ff" : "#ffffff";
      o.fillText(l.text, w / 2, top + i * lineH);
    });
    const data = o.getImageData(0, 0, w, h).data;

    // One pass at step 2 measures how much of the canvas is ink; the step that fits the cap follows from that.
    const lit = (step: number) => {
      let c = 0;
      for (let yy = 0; yy < h; yy += step) {
        const row = Math.floor(yy) * w;
        for (let xx = 0; xx < w; xx += step) if (data[(row + Math.floor(xx)) * 4 + 3] > 128) c++;
      }
      return c;
    };
    const cap = w < 640 ? 2400 : 5200;
    let step = 2;
    let count = lit(step);
    if (count > cap) {
      step = Math.min(10, Math.ceil(step * Math.sqrt(count / cap) * 2) / 2);
      count = lit(step);
    }
    n = count;
    x = new Float32Array(n);
    y = new Float32Array(n);
    tx = new Float32Array(n);
    ty = new Float32Array(n);
    vx = new Float32Array(n);
    vy = new Float32Array(n);
    tone = new Uint8Array(n);
    size = Math.max(1.4, step * 0.72);
    let i = 0;
    for (let yy = 0; yy < h; yy += step) {
      for (let xx = 0; xx < w; xx += step) {
        const p = (Math.floor(yy) * w + Math.floor(xx)) * 4;
        if (data[p + 3] <= 128 || i >= n) continue;
        tx[i] = xx;
        ty[i] = yy;
        tone[i] = data[p] < 64 ? 1 : 0; // red channel low = the blue accent colour
        // Start from a loose cloud around the centre, so the words assemble rather than fade in.
        const a = Math.random() * Math.PI * 2;
        const r = (0.2 + Math.random() * 0.9) * Math.max(w, h) * 0.55;
        x[i] = w / 2 + Math.cos(a) * r;
        y[i] = h / 2 + Math.sin(a) * r * 0.6;
        i++;
      }
    }
    startedAt = performance.now();
  };

  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    for (const t of [0, 1]) {
      ctx.fillStyle = t === 1 ? BLUE : WHITE;
      for (let i = 0; i < n; i++) if (tone[i] === t) ctx.fillRect(x[i], y[i], size, size);
    }
  };

  const frame = (now: number) => {
    raf = 0;
    if (disposed || !onScreen) return;
    const elapsed = now - startedAt;
    const pointerLive = now - lastPointerAt < 900;
    // Spring toward the target; the pull ramps in so particles travel before they lock.
    const pull = Math.min(1, elapsed / 700) * 0.05 + 0.012;
    let energy = 0;
    for (let i = 0; i < n; i++) {
      let ax = (tx[i] - x[i]) * pull;
      let ay = (ty[i] - y[i]) * pull;
      const dx = x[i] - px;
      const dy = y[i] - py;
      const d2 = dx * dx + dy * dy;
      if (d2 < 5200 && d2 > 0.01) {
        const f = (1 - d2 / 5200) * 2.4;
        const d = Math.sqrt(d2);
        ax += (dx / d) * f;
        ay += (dy / d) * f;
      }
      vx[i] = (vx[i] + ax) * 0.84;
      vy[i] = (vy[i] + ay) * 0.84;
      x[i] += vx[i];
      y[i] += vy[i];
      energy += Math.abs(vx[i]) + Math.abs(vy[i]) + Math.abs(tx[i] - x[i]) * 0.02 + Math.abs(ty[i] - y[i]) * 0.02;
    }
    draw();
    host.dataset.particles = "on";
    // Stop the loop once everything has settled and nobody is interacting.
    if (elapsed > 1500 && !pointerLive && energy / Math.max(n, 1) < 0.06) {
      for (let i = 0; i < n; i++) {
        x[i] = tx[i];
        y[i] = ty[i];
        vx[i] = 0;
        vy[i] = 0;
      }
      draw();
      return;
    }
    raf = requestAnimationFrame(frame);
  };

  const kick = () => {
    if (!raf && onScreen && !disposed) raf = requestAnimationFrame(frame);
  };

  const io = new IntersectionObserver(
    ([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) kick();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    { threshold: 0.05 },
  );

  const onMove = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    px = e.clientX - r.left;
    py = e.clientY - r.top;
    lastPointerAt = performance.now();
    kick();
  };
  const onLeave = () => {
    px = py = -1e4;
  };

  let lastW = 0;
  const ro = new ResizeObserver(() => {
    const nw = Math.round(host.getBoundingClientRect().width);
    if (nw === lastW) return;
    lastW = nw;
    build();
    kick();
  });

  // Wait for the display font so the sampled shapes match the real heading.
  void document.fonts.ready.then(() => {
    if (disposed) return;
    lastW = Math.round(host.getBoundingClientRect().width);
    build();
    io.observe(host);
    ro.observe(host);
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
  });

  return () => {
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    host.removeEventListener("pointermove", onMove);
    host.removeEventListener("pointerleave", onLeave);
    delete host.dataset.particles;
  };
}
