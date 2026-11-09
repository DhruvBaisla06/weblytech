import * as THREE from "three";

/**
 * Procedural screen content drawn with Canvas 2D. No image downloads,
 * no external fonts in WebGL. Animated screens redraw at a low rate.
 * Every chart or metric surface is stamped "ILLUSTRATIVE".
 */
export type ScreenKind =
  | "code"
  | "website"
  | "app"
  | "architecture"
  | "timeline"
  | "design"
  | "monitor-grade"
  | "dashboard"
  | "funnel"
  | "pipeline"
  | "ads"
  | "audience";

type Draw = (c: CanvasRenderingContext2D, w: number, h: number, t: number) => void;

const NAVY = "#0a0f1e";
const PANEL = "#111a2e";
const LINE = "rgba(255,255,255,0.08)";
const BLUE = "#2563eb";
const BLUE_L = "#5b8cf6";
const CREAM = "#f4efe4";
const MUTED = "rgba(244,239,228,0.45)";
const FONT = "Inter, ui-sans-serif, system-ui, sans-serif";
const MONO = "ui-monospace, Menlo, Consolas, monospace";

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

function illustrative(c: CanvasRenderingContext2D, w: number) {
  c.save();
  c.font = `600 11px ${FONT}`;
  const label = "ILLUSTRATIVE DATA";
  const tw = c.measureText(label).width + 14;
  c.fillStyle = "rgba(245,181,68,0.16)";
  rr(c, w - tw - 10, 10, tw, 20, 4);
  c.fill();
  c.fillStyle = "#f5b544";
  c.fillText(label, w - tw - 3, 24);
  c.restore();
}

/* ---------- Digital Engineering ---------- */

const codeLines: [string, string][][] = [
  [["kw", "import"], ["tx", " { createStore } "], ["kw", "from"], ["st", " \"@webly/core\""]],
  [],
  [["kw", "export async function"], ["fn", " buildExperience"], ["tx", "(brief: Brief) {"]],
  [["tx", "  "], ["kw", "const"], ["tx", " routes = "], ["fn", "planRoutes"], ["tx", "(brief.goals)"]],
  [["tx", "  "], ["kw", "const"], ["tx", " ui = "], ["kw", "await"], ["fn", " compose"], ["tx", "(routes, tokens)"]],
  [["cm", "  // ship fast, measure everything"]],
  [["tx", "  "], ["kw", "return"], ["fn", " deploy"], ["tx", "({ ui, edge: "], ["kw", "true"], ["tx", " })"]],
  [["tx", "}"]],
  [],
  [["kw", "const"], ["tx", " tokens = {"]],
  [["tx", "  navy: "], ["st", "\"#0A0F1E\""], ["tx", ","]],
  [["tx", "  electric: "], ["st", "\"#2563EB\""], ["tx", ","]],
  [["tx", "  radius: "], ["nm", "12"], ["tx", ","]],
  [["tx", "}"]],
  [],
  [["kw", "export const"], ["tx", " api = "], ["fn", "router"], ["tx", "()"]],
  [["tx", "  ."], ["fn", "get"], ["tx", "("], ["st", "\"/projects\""], ["tx", ", listProjects)"]],
  [["tx", "  ."], ["fn", "post"], ["tx", "("], ["st", "\"/inquiry\""], ["tx", ", validate, route)"]],
];
/** Second file: the code monitors alternate between two meaningful files. */
const apiLines: [string, string][][] = [
  [["kw", "import"], ["tx", " { z } "], ["kw", "from"], ["st", " \"zod\""]],
  [],
  [["kw", "const"], ["tx", " Inquiry = z."], ["fn", "object"], ["tx", "({"]],
  [["tx", "  email: z."], ["fn", "string"], ["tx", "()."], ["fn", "email"], ["tx", "(),"]],
  [["tx", "  budget: z."], ["fn", "enum"], ["tx", "(BUDGETS),"]],
  [["tx", "})"]],
  [],
  [["kw", "export async function"], ["fn", " POST"], ["tx", "(req: Request) {"]],
  [["tx", "  "], ["kw", "const"], ["tx", " data = Inquiry."], ["fn", "parse"], ["tx", "("], ["kw", "await"], ["tx", " req."], ["fn", "json"], ["tx", "())"]],
  [["cm", "  // route the lead straight into the CRM"]],
  [["tx", "  "], ["kw", "await"], ["fn", " crm"], ["tx", "."], ["fn", "createLead"], ["tx", "(data)"]],
  [["tx", "  "], ["kw", "return"], ["tx", " Response."], ["fn", "json"], ["tx", "({ ok: "], ["kw", "true"], ["tx", " })"]],
  [["tx", "}"]],
];
const CODE_FILES = [
  { name: "experience.ts", lines: codeLines },
  { name: "api.ts", lines: apiLines },
];
/** Seconds each code file stays open before the editor switches tabs. */
const CODE_FILE_SECONDS = 10;

const tokenColor: Record<string, string> = {
  kw: "#c792ea",
  fn: "#82aaff",
  st: "#c3e88d",
  nm: "#f78c6c",
  cm: "#5d6a8c",
  tx: "#d6deeb",
};

const drawCode: Draw = (c, w, h, t) => {
  c.fillStyle = "#0b1220";
  c.fillRect(0, 0, w, h);
  // title bar + tabs
  c.fillStyle = "#0e1628";
  c.fillRect(0, 0, w, 30);
  ["#ef4444", "#f5b544", "#34d399"].forEach((col, i) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc(14 + i * 16, 15, 5, 0, Math.PI * 2);
    c.fill();
  });
  const fileIndex = Math.floor(t / CODE_FILE_SECONDS) % CODE_FILES.length;
  const file = CODE_FILES[fileIndex];
  const local = t % CODE_FILE_SECONDS; // typing restarts when the tab changes
  c.font = `12px ${MONO}`;
  CODE_FILES.forEach((f, i) => {
    const x = 70 + i * 132;
    if (i === fileIndex) {
      c.fillStyle = "#15203a";
      rr(c, x, 6, 124, 24, 4);
      c.fill();
    }
    c.fillStyle = i === fileIndex ? CREAM : MUTED;
    c.fillText(f.name, x + 12, 22);
  });
  // sidebar
  c.fillStyle = "#0d1526";
  c.fillRect(0, 30, 44, h - 30);

  const lineH = 19;
  const visible = Math.floor((h - 50) / lineH);
  const lines = file.lines;
  const typed = Math.floor(local * 2.2);
  c.font = `13px ${MONO}`;
  for (let i = 0; i < Math.min(visible, lines.length); i++) {
    const y = 52 + i * lineH;
    c.fillStyle = "#3b4766";
    c.fillText(String(i + 1).padStart(2, " "), 12, y);
    if (i > typed) continue;
    let x = 58;
    for (const [k, s] of lines[i]) {
      c.fillStyle = tokenColor[k];
      c.fillText(s, x, y);
      x += c.measureText(s).width;
    }
    if (i === Math.min(typed, lines.length - 1) && Math.floor(t * 2) % 2 === 0) {
      c.fillStyle = BLUE_L;
      c.fillRect(x + 2, y - 12, 7, 15);
    }
  }
  // status bar
  c.fillStyle = BLUE;
  c.fillRect(0, h - 20, w, 20);
  c.fillStyle = "#fff";
  c.font = `11px ${MONO}`;
  const done = typed >= lines.length;
  c.fillText(done ? "main  ✓ typecheck  ✓ lint  ✓ tests" : "main  … compiling", 10, h - 6);
};

const drawWebsite: Draw = (c, w, h, t) => {
  c.fillStyle = "#e9edf5";
  c.fillRect(0, 0, w, h);
  // browser chrome
  c.fillStyle = "#d7dce7";
  c.fillRect(0, 0, w, 26);
  c.fillStyle = "#fff";
  rr(c, 60, 5, w - 120, 16, 8);
  c.fill();
  // nav
  c.fillStyle = NAVY;
  c.fillRect(0, 26, w, 34);
  c.fillStyle = "#fff";
  c.font = `700 14px ${FONT}`;
  c.fillText("Studio", 18, 48);
  c.fillStyle = "rgba(255,255,255,0.55)";
  for (let i = 0; i < 4; i++) c.fillRect(w - 230 + i * 50, 41, 34, 4);
  // hero
  const build = (Math.sin(t * 0.6) + 1) / 2; // assemble cycle
  c.fillStyle = NAVY;
  c.fillRect(0, 60, w, h * 0.42);
  c.fillStyle = "#fff";
  c.font = `700 ${Math.round(w * 0.045)}px ${FONT}`;
  const pricing = Math.floor(t / 12) % 2 === 1; // the preview navigates between two pages
  c.fillText(pricing ? "Simple, honest" : "Products that move", 24, 60 + h * 0.15);
  c.fillText(pricing ? "pricing." : "business forward.", 24, 60 + h * 0.15 + w * 0.052);
  c.fillStyle = BLUE;
  rr(c, 24, 60 + h * 0.3, 110, 26, 13);
  c.fill();
  c.fillStyle = "rgba(37,99,235,0.35)";
  rr(c, w * 0.58, 76, w * 0.36, h * 0.34, 10);
  c.fill();
  // cards with wireframe→fill
  const cardsY = 60 + h * 0.48;
  for (let i = 0; i < 3; i++) {
    const x = 24 + i * ((w - 48) / 3);
    const cw = (w - 48) / 3 - 14;
    const filled = build > i / 3;
    c.strokeStyle = "#9aa6c0";
    c.setLineDash(filled ? [] : [5, 4]);
    c.lineWidth = 1.5;
    rr(c, x, cardsY, cw, h * 0.4, 8);
    if (filled) {
      c.fillStyle = "#fff";
      c.fill();
    }
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = filled ? "#c9d4ea" : "transparent";
    rr(c, x + 10, cardsY + 10, cw - 20, h * 0.17, 6);
    c.fill();
    c.fillStyle = filled ? "#1b2541" : "#c3cad8";
    c.fillRect(x + 10, cardsY + h * 0.22, cw * 0.7, 7);
    c.fillRect(x + 10, cardsY + h * 0.27, cw * 0.5, 5);
  }
};

const drawApp: Draw = (c, w, h, t) => {
  c.fillStyle = "#0e1426";
  c.fillRect(0, 0, w, h);
  c.fillStyle = CREAM;
  c.font = `600 13px ${FONT}`;
  c.fillText("9:41", 20, 26);
  c.font = `700 22px ${FONT}`;
  c.fillText("Today", 20, 70);
  const active = Math.floor(t * 0.8) % 4;
  for (let i = 0; i < 4; i++) {
    const y = 90 + i * 86;
    c.fillStyle = i === active ? BLUE : "#18213a";
    rr(c, 16, y, w - 32, 72, 14);
    c.fill();
    c.fillStyle = i === active ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.6)";
    c.fillRect(32, y + 20, (w - 64) * 0.6, 9);
    c.fillStyle = i === active ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.3)";
    c.fillRect(32, y + 40, (w - 64) * 0.4, 7);
  }
  c.fillStyle = "#121a30";
  c.fillRect(0, h - 56, w, 56);
  for (let i = 0; i < 4; i++) {
    c.fillStyle = i === 0 ? BLUE_L : "rgba(255,255,255,0.35)";
    c.beginPath();
    c.arc(w * (0.15 + i * 0.233), h - 28, 7, 0, Math.PI * 2);
    c.fill();
  }
};

const drawArchitecture: Draw = (c, w, h, t) => {
  c.fillStyle = "#08101f";
  c.fillRect(0, 0, w, h);
  c.strokeStyle = "rgba(91,140,246,0.12)";
  c.lineWidth = 1;
  for (let x = 0; x < w; x += 24) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, h);
    c.stroke();
  }
  for (let y = 0; y < h; y += 24) {
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(w, y);
    c.stroke();
  }
  const nodes = [
    { x: 0.1, y: 0.25, l: "Web" },
    { x: 0.1, y: 0.65, l: "Mobile" },
    { x: 0.38, y: 0.45, l: "Edge API" },
    { x: 0.64, y: 0.2, l: "Auth" },
    { x: 0.64, y: 0.45, l: "Services" },
    { x: 0.64, y: 0.72, l: "Queue" },
    { x: 0.88, y: 0.45, l: "Database" },
  ];
  const edges = [
    [0, 2],
    [1, 2],
    [2, 3],
    [2, 4],
    [2, 5],
    [4, 6],
    [5, 6],
  ];
  const bw = w * 0.15;
  const bh = h * 0.13;
  edges.forEach(([a, b], i) => {
    const A = nodes[a];
    const B = nodes[b];
    c.strokeStyle = "rgba(91,140,246,0.55)";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(A.x * w, A.y * h);
    c.lineTo(B.x * w, B.y * h);
    c.stroke();
    const p = (t * 0.5 + i * 0.17) % 1;
    c.fillStyle = "#93b4fb";
    c.beginPath();
    c.arc(A.x * w + (B.x - A.x) * w * p, A.y * h + (B.y - A.y) * h * p, 3.5, 0, Math.PI * 2);
    c.fill();
  });
  c.font = `600 ${Math.round(h * 0.045)}px ${FONT}`;
  c.textAlign = "center";
  nodes.forEach((n) => {
    c.fillStyle = "#101b33";
    rr(c, n.x * w - bw / 2, n.y * h - bh / 2, bw, bh, 8);
    c.fill();
    c.strokeStyle = BLUE_L;
    c.lineWidth = 1.5;
    c.stroke();
    c.fillStyle = CREAM;
    c.fillText(n.l, n.x * w, n.y * h + h * 0.016);
  });
  c.textAlign = "left";
  c.fillStyle = MUTED;
  c.font = `600 12px ${FONT}`;
  c.fillText("SYSTEM ARCHITECTURE", 14, 22);
};

/* ---------- Content Studio ---------- */

const drawTimeline: Draw = (c, w, h, t) => {
  c.fillStyle = "#121212";
  c.fillRect(0, 0, w, h);
  // viewer
  const vh = h * 0.5;
  const g = c.createLinearGradient(0, 0, w, vh);
  g.addColorStop(0, "#3a2c1c");
  g.addColorStop(1, "#c08a4a");
  c.fillStyle = "#000";
  c.fillRect(w * 0.25, 10, w * 0.5, vh - 14);
  c.fillStyle = g;
  c.fillRect(w * 0.25 + 4, 14, w * 0.5 - 8, vh - 22);
  c.fillStyle = "rgba(0,0,0,0.35)";
  c.beginPath();
  c.ellipse(w * 0.5, vh * 0.62, w * 0.06, vh * 0.32, 0, 0, Math.PI * 2);
  c.fill();
  // tracks
  const top = vh + 10;
  const trackH = (h - top - 10) / 4;
  const colors = ["#5b8cf6", "#8b5cf6", "#34d399", "#f5b544"];
  for (let r = 0; r < 4; r++) {
    const y = top + r * trackH;
    c.fillStyle = "#1c1c1c";
    c.fillRect(0, y, w, trackH - 3);
    let x = 40 + ((r * 37) % 60);
    let k = 0;
    while (x < w) {
      const cw = 50 + ((r * 31 + k * 47) % 90);
      c.fillStyle = colors[r];
      c.globalAlpha = 0.75;
      rr(c, x, y + 3, cw, trackH - 9, 3);
      c.fill();
      c.globalAlpha = 1;
      x += cw + 8 + ((k * 13) % 20);
      k++;
    }
  }
  const px = ((t * 40) % (w - 40)) + 40;
  c.fillStyle = "#ef4444";
  c.fillRect(px, top - 6, 2, h - top);
  c.beginPath();
  c.moveTo(px - 6, top - 10);
  c.lineTo(px + 8, top - 10);
  c.lineTo(px + 1, top - 2);
  c.fill();
};

const drawDesign: Draw = (c, w, h, t) => {
  c.fillStyle = "#1e1e22";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#26262b";
  c.fillRect(0, 0, w * 0.18, h);
  c.fillRect(w * 0.82, 0, w * 0.18, h);
  for (let i = 0; i < 8; i++) {
    c.fillStyle = i === 2 ? "rgba(37,99,235,0.6)" : "rgba(255,255,255,0.12)";
    c.fillRect(10, 20 + i * 22, w * 0.18 - 20, 12);
  }
  // artboards
  const boards = [
    { x: 0.22, y: 0.1, bw: 0.17, bh: 0.55 },
    { x: 0.42, y: 0.1, bw: 0.17, bh: 0.55 },
    { x: 0.62, y: 0.1, bw: 0.17, bh: 0.3 },
  ];
  boards.forEach((b, i) => {
    c.fillStyle = i === 1 ? CREAM : "#f8f6f1";
    c.fillRect(b.x * w, b.y * h, b.bw * w, b.bh * h);
    c.fillStyle = i === 0 ? "#c08a4a" : i === 1 ? NAVY : BLUE;
    c.fillRect(b.x * w + 6, b.y * h + 6, b.bw * w - 12, b.bh * h * 0.55);
    c.fillStyle = "#222";
    c.fillRect(b.x * w + 6, b.y * h + b.bh * h * 0.66, b.bw * w * 0.7, 6);
    c.fillRect(b.x * w + 6, b.y * h + b.bh * h * 0.76, b.bw * w * 0.5, 4);
  });
  // selection box animating
  const s = boards[Math.floor(t * 0.5) % 3];
  c.strokeStyle = "#5b8cf6";
  c.lineWidth = 2;
  c.strokeRect(s.x * w - 3, s.y * h - 3, s.bw * w + 6, s.bh * h + 6);
  // swatches
  ["#0a0f1e", "#2563eb", "#ffffff", "#f4efe4", "#c08a4a"].forEach((col, i) => {
    c.fillStyle = col;
    c.fillRect(w * 0.84 + (i % 3) * 22, 30 + Math.floor(i / 3) * 22, 16, 16);
  });
};

const drawGrade: Draw = (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "#1a2433");
  g.addColorStop(0.55, "#a87443");
  g.addColorStop(1, "#2b1d12");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.fillStyle = "rgba(0,0,0,0.4)";
  c.beginPath();
  c.ellipse(w * 0.55, h * 0.6, w * 0.12, h * 0.38, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "rgba(255,255,255,0.4)";
  c.lineWidth = 1;
  c.strokeRect(w * 0.1, h * 0.1, w * 0.8, h * 0.8);
  c.fillStyle = "#fff";
  c.font = `600 12px ${MONO}`;
  c.fillText("A001_C004  23.976  ISO 800  5600K", 12, h - 10);
};

/* ---------- Growth Lab ---------- */

const drawDashboard: Draw = (c, w, h, t) => {
  c.fillStyle = "#0b1222";
  c.fillRect(0, 0, w, h);
  c.fillStyle = CREAM;
  c.font = `700 15px ${FONT}`;
  const views = ["Campaign Overview", "Weekly Leads Report", "Channel Comparison"];
  c.fillText(views[Math.floor(t / 8) % views.length], 16, 26);
  illustrative(c, w);
  // KPI tiles (labels only, sample bars instead of numbers)
  const labels = ["Reach", "Clicks", "Leads", "Cost / lead"];
  labels.forEach((l, i) => {
    const x = 16 + i * ((w - 32) / 4);
    const tw = (w - 32) / 4 - 10;
    c.fillStyle = PANEL;
    rr(c, x, 42, tw, 54, 8);
    c.fill();
    c.fillStyle = MUTED;
    c.font = `500 11px ${FONT}`;
    c.fillText(l, x + 10, 60);
    c.fillStyle = i === 2 ? BLUE_L : CREAM;
    c.fillRect(x + 10, 72, tw * (0.4 + 0.12 * i), 10);
  });
  // line chart
  const cx = 16;
  const cy = 110;
  const cw = w - 32;
  const ch = h - cy - 16;
  c.fillStyle = PANEL;
  rr(c, cx, cy, cw, ch, 8);
  c.fill();
  c.strokeStyle = LINE;
  for (let i = 1; i < 4; i++) {
    c.beginPath();
    c.moveTo(cx, cy + (ch / 4) * i);
    c.lineTo(cx + cw, cy + (ch / 4) * i);
    c.stroke();
  }
  const series = (k: number, phase: number) => {
    c.beginPath();
    for (let i = 0; i <= 40; i++) {
      const x = cx + 10 + (i / 40) * (cw - 20);
      const v = 0.35 + 0.18 * Math.sin(i * 0.35 + phase + t * 0.6) + 0.006 * i * k;
      const y = cy + ch - 10 - v * (ch - 20);
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
  };
  c.lineWidth = 2.5;
  c.strokeStyle = BLUE_L;
  series(10, 0);
  c.stroke();
  c.strokeStyle = "rgba(125,211,252,0.6)";
  c.lineWidth = 1.5;
  series(4, 1.7);
  c.stroke();
};

const drawFunnel: Draw = (c, w, h, t) => {
  c.fillStyle = "#0b1222";
  c.fillRect(0, 0, w, h);
  c.fillStyle = CREAM;
  c.font = `700 15px ${FONT}`;
  c.fillText("Conversion Funnel", 16, 26);
  illustrative(c, w);
  const stages = ["Impressions", "Visits", "Engaged", "Leads", "Customers"];
  const top = 50;
  const sh = (h - top - 16) / stages.length;
  stages.forEach((s, i) => {
    const frac = 1 - i * 0.17;
    const pulse = 0.02 * Math.sin(t * 1.5 - i);
    const bw = (w - 60) * (frac + pulse);
    const x = (w - bw) / 2;
    c.fillStyle = `rgba(37,99,235,${0.9 - i * 0.13})`;
    rr(c, x, top + i * sh, bw, sh - 8, 6);
    c.fill();
    c.fillStyle = "#fff";
    c.font = `600 12px ${FONT}`;
    c.textAlign = "center";
    c.fillText(s, w / 2, top + i * sh + sh / 2);
    c.textAlign = "left";
  });
};

const drawPipeline: Draw = (c, w, h, t) => {
  c.fillStyle = "#0b1222";
  c.fillRect(0, 0, w, h);
  c.fillStyle = CREAM;
  c.font = `700 15px ${FONT}`;
  c.fillText("Lead Pipeline", 16, 26);
  illustrative(c, w);
  const cols = ["New", "Contacted", "Qualified", "Proposal", "Won"];
  const colW = (w - 32) / cols.length;
  const moving = Math.floor(t * 0.7) % cols.length;
  cols.forEach((name, i) => {
    const x = 16 + i * colW;
    c.fillStyle = PANEL;
    rr(c, x, 42, colW - 8, h - 56, 8);
    c.fill();
    c.fillStyle = MUTED;
    c.font = `600 11px ${FONT}`;
    c.fillText(name.toUpperCase(), x + 8, 60);
    const count = 4 - Math.floor(i * 0.7);
    for (let k = 0; k < count; k++) {
      const highlight = i === moving && k === 0;
      c.fillStyle = highlight ? BLUE : "#18233f";
      rr(c, x + 6, 70 + k * 40, colW - 20, 32, 6);
      c.fill();
      c.fillStyle = highlight ? "#fff" : "rgba(255,255,255,0.5)";
      c.fillRect(x + 14, 80 + k * 40, (colW - 40) * 0.7, 5);
      c.fillStyle = "rgba(255,255,255,0.25)";
      c.fillRect(x + 14, 90 + k * 40, (colW - 40) * 0.4, 4);
    }
  });
};

const drawAds: Draw = (c, w, h, t) => {
  c.fillStyle = "#0b1222";
  c.fillRect(0, 0, w, h);
  c.fillStyle = CREAM;
  c.font = `700 15px ${FONT}`;
  c.fillText("Ad Creative Variants", 16, 26);
  const n = 3;
  const cw = (w - 16 * (n + 1)) / n;
  const best = Math.floor(t * 0.4) % n;
  for (let i = 0; i < n; i++) {
    const x = 16 + i * (cw + 16);
    c.fillStyle = "#f8f6f1";
    rr(c, x, 42, cw, h - 58, 10);
    c.fill();
    const g = c.createLinearGradient(x, 42, x + cw, 42 + h * 0.45);
    g.addColorStop(0, ["#1d4fd0", "#c08a4a", "#0e1426"][i]);
    g.addColorStop(1, ["#7dd3fc", "#3a2c1c", "#2563eb"][i]);
    c.fillStyle = g;
    rr(c, x + 6, 48, cw - 12, h * 0.45, 6);
    c.fill();
    c.fillStyle = "#111";
    c.fillRect(x + 10, 60 + h * 0.47, cw * 0.7, 7);
    c.fillRect(x + 10, 72 + h * 0.47, cw * 0.5, 5);
    c.fillStyle = BLUE;
    rr(c, x + 10, h - 46, cw * 0.5, 20, 10);
    c.fill();
    if (i === best) {
      c.strokeStyle = "#34d399";
      c.lineWidth = 3;
      rr(c, x - 2, 40, cw + 4, h - 54, 12);
      c.stroke();
    }
  }
};

const drawAudience: Draw = (c, w, h, t) => {
  c.fillStyle = "#0b1222";
  c.fillRect(0, 0, w, h);
  c.fillStyle = CREAM;
  c.font = `700 15px ${FONT}`;
  c.fillText("Audience Segments", 16, 26);
  illustrative(c, w);
  const clusters = [
    { x: 0.28, y: 0.45, r: 0.16, col: "91,140,246" },
    { x: 0.62, y: 0.38, r: 0.12, col: "125,211,252" },
    { x: 0.5, y: 0.72, r: 0.1, col: "244,239,228" },
  ];
  let seed = 7;
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  clusters.forEach((cl) => {
    for (let i = 0; i < 70; i++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * cl.r;
      const wob = 0.004 * Math.sin(t + i);
      c.fillStyle = `rgba(${cl.col},${0.4 + rand() * 0.6})`;
      c.beginPath();
      c.arc((cl.x + Math.cos(a) * d + wob) * w, (cl.y + Math.sin(a) * d * 1.4) * h, 2.6, 0, Math.PI * 2);
      c.fill();
    }
  });
};

const drawers: Record<ScreenKind, Draw> = {
  code: drawCode,
  website: drawWebsite,
  app: drawApp,
  architecture: drawArchitecture,
  timeline: drawTimeline,
  design: drawDesign,
  "monitor-grade": drawGrade,
  dashboard: drawDashboard,
  funnel: drawFunnel,
  pipeline: drawPipeline,
  ads: drawAds,
  audience: drawAudience,
};

export const STATIC_KINDS: ReadonlySet<ScreenKind> = new Set(["monitor-grade"]);

export type ScreenSurface = {
  texture: THREE.CanvasTexture;
  draw: (t: number) => void;
  dispose: () => void;
};

export function createScreen(kind: ScreenKind, width: number, height: number): ScreenSurface {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const draw = (t: number) => {
    if (!ctx) return;
    drawers[kind](ctx, width, height, t);
    texture.needsUpdate = true;
  };
  draw(0);
  return { texture, draw, dispose: () => texture.dispose() };
}
