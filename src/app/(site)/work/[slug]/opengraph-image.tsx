import { ogSize, renderOgImage } from "@/lib/og-image";

export const alt = "Webly Tech Work: Work, labelled honestly.";
export const size = ogSize;
export const contentType = "image/png";

export default function OpengraphImage() {
  return renderOgImage({ eyebrow: "Work", title: "Work, labelled honestly." });
}
