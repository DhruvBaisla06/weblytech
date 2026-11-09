import { ogSize, renderOgImage } from "@/lib/og-image";

export const alt = "Webly Tech Digital Engineering: From first line of code to the final experience.";
export const size = ogSize;
export const contentType = "image/png";

export default function OpengraphImage() {
  return renderOgImage({ eyebrow: "01 · Digital Engineering", title: "From first line of code to the final experience.", accent: "#5b8cf6" });
}
