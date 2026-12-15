"use client";

import { useEffect, useState } from "react";
import MobileTypewriter from "./MobileTypewriter";
import { ANDROID_APK } from "@/lib/download";
import InstallButton from "./InstallButton";

/**
 * /app is a phone app. On a phone (or inside the preview frame) it runs full-screen.
 * On a computer it shows the live app inside a phone, plus a QR code to open it on your phone.
 */
export default function AppShell() {
  const [view, setView] = useState<"phone" | "desktop" | null>(null);
  const [framed, setFramed] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    const framed = new URLSearchParams(window.location.search).has("frame");
    const phone = window.matchMedia("(max-width: 600px), (pointer: coarse)").matches;
    setFramed(framed);
    setView(framed || phone ? "phone" : "desktop");
  }, []);

  if (view === null) return <div className="appshell-blank" />;
  if (view === "phone") return <MobileTypewriter framed={framed} />;

  return (
    <main className="appshell">
      <header className="site-head">
        <a href="/" className="wordmark" aria-label="Platen">
          <span className="wordmark-type" />
        </a>
        <nav className="site-nav">
          <InstallButton />
        </nav>
      </header>

      <section className="appshell-body">
        <figure className="app-art" aria-label="Platen">
          <div className="app-art-lockup">
            <span className="app-art-word" aria-hidden />
          </div>
        </figure>

        <div className="app-copy">
          <p>
            Platen is a typewriter for letters that matter. One page, three thousand characters and a lamp to write by,
            with every keystroke kept on the sheet the way a real machine keeps it.
          </p>
          <p>
            Write slowly, then send it as a link that types itself out for the person reading.
          </p>
          <p>
            It is free and there is no account.
          </p>
          <nav className="app-links" aria-label="Get the app">
            <a href={ANDROID_APK}>Android</a>
            <button type="button" onClick={() => setIos((v) => !v)} aria-expanded={ios}>
              iPhone
            </button>
            <a href="/write">Write in the browser</a>
          </nav>
          {ios && (
            <p className="app-note">
              Open this page in Safari on your iPhone, tap Share, then Add to Home Screen.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
