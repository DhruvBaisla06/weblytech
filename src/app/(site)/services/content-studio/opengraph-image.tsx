import { ogSize, renderOgImage } from "@/lib/og-image";

export const alt = "Webly Tech Content Studio: Make your brand impossible to ignore.";
export const size = ogSize;
export const contentType = "image/png";

export default function OpengraphImage() {
  return renderOgImage({ eyebrow: "02 · Content Studio", title: "Make your brand impossible to ignore.", accent: "#f4c98a" });
}
