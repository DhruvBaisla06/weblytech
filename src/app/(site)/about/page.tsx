import type { Metadata } from "next";
import { AboutClosing } from "@/components/about/AboutClosing";
import { AboutOpening } from "@/components/about/AboutOpening";
import { Divisions } from "@/components/about/Divisions";
import { Leadership } from "@/components/about/Leadership";
import { MetricsPanel } from "@/components/about/MetricsPanel";
import { Philosophy } from "@/components/about/Philosophy";
import { StoryTimeline } from "@/components/about/StoryTimeline";
import "@/components/about/about.css";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "About",
  path: "/about",
  description:
    "Webly Tech is a creative growth agency founded in 2024, bringing digital engineering, content and growth marketing together under one roof.",
});

export default function AboutPage() {
  return (
    <>
      <AboutOpening />
      <StoryTimeline />
      <MetricsPanel />
      <Leadership />
      <Divisions />
      <Philosophy />
      <AboutClosing />
    </>
  );
}
