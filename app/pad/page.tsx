import type { Metadata, Viewport } from "next";
import MobileTypewriter from "@/components/MobileTypewriter";

/** The app itself: the installed Android app and the home-screen web app both open here. */
export const metadata: Metadata = {
  title: "Platen",
  description: "A typewriter for letters that matter.",
};

export const viewport: Viewport = {
  themeColor: "#f3eee3",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function PadPage() {
  return <MobileTypewriter />;
}
