import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };

/**
 * Shared Open Graph card renderer (1200×630). Uses the built-in font so the
 * build never depends on downloading fonts. Pure layout, no photography.
 */
export function renderOgImage({ eyebrow, title, accent = "#5b8cf6" }: { eyebrow: string; title: string; accent?: string }) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: `radial-gradient(60% 80% at 15% 10%, ${accent}55, transparent 60%), linear-gradient(160deg, #0e1426, #060a15)`,
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 6,
              background: "#2563eb",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 34,
              fontWeight: 700,
            }}
          >
            W
          </div>
          <div style={{ fontSize: 32, letterSpacing: -0.5 }}>Webly Tech</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 24, letterSpacing: 6, textTransform: "uppercase", color: accent }}>{eyebrow}</div>
          <div style={{ marginTop: 20, fontSize: 68, lineHeight: 1.05, letterSpacing: -1.5, maxWidth: 1000 }}>{title}</div>
        </div>
        <div style={{ display: "flex", height: 3, width: 240, background: accent }} />
      </div>
    ),
    ogSize,
  );
}
