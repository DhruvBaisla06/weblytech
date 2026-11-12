import { ogSize, renderOgImage } from "@/lib/og-image";

export const alt = "Webly Tech Privacy notice.";
export const size = ogSize;
export const contentType = "image/png";

export default function OpengraphImage() {
  return renderOgImage({ eyebrow: "Privacy", title: "Privacy notice." });
}
