"use client";

import { useEffect, useRef, useState } from "react";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

/**
 * "Get the app": installs the Platen PWA where the browser allows it,
 * shows Add-to-Home-Screen steps on iOS, and otherwise opens the app.
 */
export default function InstallButton() {
  const deferred = useRef<BIPEvent | null>(null);
  const [canPrompt, setCanPrompt] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [tip, setTip] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    setInstalled(window.matchMedia("(display-mode: standalone)").matches);
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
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

  return (
    <div className="install">
      <button className="install-btn" onClick={onClick}>
        <span className="install-ico">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {installed ? <path d="M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM11 17h2" /> : <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />}
        </svg>
        </span>
        {installed ? "Open app" : canPrompt ? "Install" : "Get the app"}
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
