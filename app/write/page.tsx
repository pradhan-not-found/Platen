import type { Metadata } from "next";
import Typewriter from "@/components/Typewriter";
import InstallButton from "@/components/InstallButton";

export const metadata: Metadata = {
  title: "Write a letter — Platen",
  description: "A fresh sheet in the machine. Type your letter, then send it.",
};

export default function WritePage() {
  return (
    <main className="site write">
      <header className="site-head">
        <a href="/" className="wordmark" aria-label="Platen">
          <span className="wordmark-type" />
        </a>
        <InstallButton />
      </header>
      <div className="write-gap" />
      <Typewriter blank />
    </main>
  );
}
