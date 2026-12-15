"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import MobileTypewriter from "./MobileTypewriter";
import { DOWNLOADS } from "@/lib/download";
import InstallButton from "./InstallButton";

/**
 * /app is a phone app. On a phone (or inside the preview frame) it runs full-screen.
 * On a computer it shows the live app inside a phone, plus a QR code to open it on your phone.
 */
export default function AppShell() {
  const [view, setView] = useState<"phone" | "desktop" | null>(null);
  const [framed, setFramed] = useState(false);
  const [qr, setQr] = useState("");
  const screenRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);

  // Render the preview at a real phone width (390px) and scale it into the frame,
  // so the app inside looks exactly as it does on a phone.
  useEffect(() => {
    const el = screenRef.current, f = frameRef.current;
    if (!el || !f) return;
    const fit = () => {
      const k = el.clientWidth / 390;
      f.style.width = "390px";
      f.style.height = `${el.clientHeight / k}px`;
      f.style.transform = `scale(${k})`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [view]);

  useEffect(() => {
    const framed = new URLSearchParams(window.location.search).has("frame");
    const phone = window.matchMedia("(max-width: 600px), (pointer: coarse)").matches;
    setFramed(framed);
    setView(framed || phone ? "phone" : "desktop");
  }, []);

  useEffect(() => {
    if (view !== "desktop") return;
    QRCode.toString(`${window.location.origin}/app`, { type: "svg", margin: 0, color: { dark: "#141312", light: "#0000" } }).then(setQr);
  }, [view]);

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
        <div className="appshell-copy">
          <p className="caps appshell-eyebrow">The app</p>
          <h1>A typewriter that lives in your pocket.</h1>
          <p className="appshell-text">One page, three thousand characters and a lamp to write by. Free, with no account.</p>

          <div className="appshell-ways">
            <div className="appshell-way">
              <div className="qr" aria-label="QR code to open Platen on your phone" dangerouslySetInnerHTML={{ __html: qr }} />
              <div>
                <p className="caps">On your phone</p>
                <p className="appshell-small">Scan to open it, then add it to your home screen.</p>
              </div>
            </div>
            <div className="appshell-way appshell-dl">
              <p className="caps">On your computer</p>
              <div className="dl-row">
                {(Object.keys(DOWNLOADS) as (keyof typeof DOWNLOADS)[]).map((k) => (
                  <a key={k} className="dl-btn" href={DOWNLOADS[k].url}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M12 3.5v11M7 10l5 5 5-5M4.5 20h15" />
                    </svg>
                    {DOWNLOADS[k].label}
                  </a>
                ))}
              </div>
              <p className="appshell-small">Updates itself when a new version is out.</p>
            </div>
          </div>
        </div>

        <div className="phone" aria-label="Live preview of the Platen app">
          <div className="phone-screen" ref={screenRef}>
            <iframe ref={frameRef} src="/app?frame=1" title="Platen app preview" />
          </div>
          <span className="phone-island" />
          <span className="phone-btn phone-btn-a" />
          <span className="phone-btn phone-btn-b" />
          <span className="phone-btn phone-btn-c" />
        </div>
      </section>
    </main>
  );
}
