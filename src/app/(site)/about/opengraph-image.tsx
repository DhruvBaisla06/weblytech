import { ogSize, renderOgImage } from "@/lib/og-image";

export const alt = "Webly Tech About: Product, story and growth, built together.";
export const size = ogSize;
export const contentType = "image/png";

export default function OpengraphImage() {
  return renderOgImage({ eyebrow: "About", title: "Product, story and growth, built together." });
}
