import { ogSize, renderOgImage } from "@/lib/og-image";

export const alt = "Webly Tech: We build what moves business.";
export const size = ogSize;
export const contentType = "image/png";

export default function OpengraphImage() {
  return renderOgImage({ eyebrow: "Digital studio", title: "We build what moves business.", accent: "#5b8cf6" });
}
