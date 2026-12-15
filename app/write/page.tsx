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
        <a href="/" className="wordmark">
          <span className="wordmark-well">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="wordmark-logo" src="/typewriter.png" alt="" width={30} height={26} />
          </span>
          Platen
        </a>
        <InstallButton />
      </header>
      <div className="write-gap" />
      <Typewriter blank />
    </main>
  );
}
