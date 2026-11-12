import { ogSize, renderOgImage } from "@/lib/og-image";

export const alt = "Webly Tech Work: Brands we create with.";
export const size = ogSize;
export const contentType = "image/png";

export default function OpengraphImage() {
  return renderOgImage({ eyebrow: "Work", title: "Brands we create with." });
}
