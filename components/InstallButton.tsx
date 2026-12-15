"use client";

import { useEffect, useRef, useState } from "react";
import { DOWNLOADS, desktopOS, isDesktopApp, type DesktopOS } from "@/lib/download";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

/**
 * "install": on a computer it downloads the Platen desktop app for that OS
 * (no sign-up); on phones it installs the Platen PWA, or shows the
 * Add-to-Home-Screen steps on iOS. Hidden inside the desktop app itself.
 */
export default function InstallButton() {
  const deferred = useRef<BIPEvent | null>(null);
  const [canPrompt, setCanPrompt] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [tip, setTip] = useState(false);
  const [ios, setIos] = useState(false);
  const [os, setOs] = useState<DesktopOS | null>(null);
  const [inApp, setInApp] = useState(false);

  useEffect(() => {
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    setInstalled(window.matchMedia("(display-mode: standalone)").matches);
    setOs(desktopOS());
    setInApp(isDesktopApp());
    // the desktop app bundles every file already; the offline worker is only for browsers
    if ("serviceWorker" in navigator && !isDesktopApp()) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const onPrompt = (e: Event) => {
      e.preventDefault();
      deferred.current = e as BIPEvent;
      setCanPrompt(true);
    };
    const onInstalled = () => {
      setInstalled(true);
      setCanPrompt(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const onClick = async () => {
    // computers: start the desktop download straight away
    if (os) {
      window.location.href = DOWNLOADS[os].url;
      return;
    }
    if (deferred.current) {
      await deferred.current.prompt();
      const { outcome } = await deferred.current.userChoice;
      if (outcome === "accepted") setInstalled(true);
      deferred.current = null;
      setCanPrompt(false);
      return;
    }
    if (ios && !installed) {
      setTip((t) => !t);
      return;
    }
    window.location.href = "/app";
  };

  if (inApp) return null;
  const label = os ? `Download Platen for ${DOWNLOADS[os].label}` : installed ? "Open app" : canPrompt ? "Install" : "Get the app";

  return (
    <div className="install">
      <button className="install-btn" onClick={onClick} aria-label={label} title={label}>
        <svg className="install-ico" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <defs>
            <filter id="install-ink" x="-20%" y="-20%" width="140%" height="140%">
              <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="3" />
              <feDisplacementMap in="SourceGraphic" scale="1.1" />
            </filter>
          </defs>
          <g filter="url(#install-ink)">
            <path d="M12 3.5v11M7 10l5 5 5-5M4.5 20h15" />
          </g>
        </svg>
        <span className="install-word" aria-hidden>
          <span className="engrave-ink" />
        </span>
      </button>
      {tip && (
        <div className="install-tip" role="dialog" aria-label="Install on iPhone">
          <p>
            Tap <b>Share</b> <span aria-hidden>&#x2191;</span> in Safari, then <b>Add to Home Screen</b>.
          </p>
          <a href="/app">Or open it in the browser &rarr;</a>
        </div>
      )}
    </div>
  );
}
