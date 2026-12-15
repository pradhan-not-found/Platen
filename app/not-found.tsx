import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";

export const metadata: Metadata = { title: "Page not found — Platen" };

// Root not-found ships with every route, so it stays a Server Component.
export default function NotFound() {
  return (
    <main className="site">
      <header className="site-head">
        <Link href="/" className="wordmark" aria-label="Platen">
          <span className="wordmark-type" />
        </Link>
      </header>

      <section className="intro">
        <Logo />
        <p className="nf-code">404</p>
        <p className="intro-text">This page was never typed. The sheet is blank, and the machine is waiting for you.</p>
        <div className="intro-links">
          <Link href="/" className="engrave" aria-label="Back to Platen" style={{ ["--wm" as string]: "url(/wordmark.png)", width: 70, height: 18.4 }}>
            <span className="engrave-ink" />
          </Link>
          <Link href="/write" className="engrave" aria-label="Write a letter" style={{ ["--wm" as string]: "url(/write-a-letter.png)", width: 151.8, height: 19.3 }}>
            <span className="engrave-ink" />
          </Link>
        </div>
      </section>
    </main>
  );
}
