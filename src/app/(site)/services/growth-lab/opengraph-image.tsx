import { ogSize, renderOgImage } from "@/lib/og-image";

export const alt = "Webly Tech Growth Lab: Turn attention into revenue.";
export const size = ogSize;
export const contentType = "image/png";

export default function OpengraphImage() {
  return renderOgImage({ eyebrow: "03 · Growth Lab", title: "Turn attention into revenue.", accent: "#7dd3fc" });
}
