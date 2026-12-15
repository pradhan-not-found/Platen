import type { Metadata, Viewport } from "next";
import AppShell from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Get the app — Platen",
  description: "A typewriter for letters that matter.",
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function AppPage() {
  return <AppShell />;
}
