import { ogSize, renderOgImage } from "@/lib/og-image";

export const alt = "Webly Tech: Start a project.";
export const size = ogSize;
export const contentType = "image/png";

export default function OpengraphImage() {
  return renderOgImage({ eyebrow: "Start a project", title: "Let's build what moves your business." });
}
