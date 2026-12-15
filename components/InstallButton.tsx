"use client";

import { useEffect, useState } from "react";
import { ANDROID_APK } from "@/lib/download";

/**
 * "install": downloads the Platen Android app straight away. iPhone has no app file to
 * download, so there it shows the Add to Home Screen steps instead.
 */
export default function InstallButton() {
  const [tip, setTip] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  // a plain link, so the download starts even before any script has loaded
  const onClick = (e: React.MouseEvent) => {
    if (!ios) return;
    e.preventDefault();
    setTip((t) => !t);
  };

  const label = ios ? "Add Platen to your home screen" : "Download the Platen app";

  return (
    <div className="install">
      <a className="install-btn" href={ANDROID_APK} onClick={onClick} aria-label={label} title={label}>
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
      </a>
      {tip && (
        <div className="install-tip" role="dialog" aria-label="Install on iPhone">
          <p>
            Tap <b>Share</b> <span aria-hidden>&#x2191;</span> in Safari, then <b>Add to Home Screen</b>.
          </p>
          <a href="/pad">Or write in the browser &rarr;</a>
        </div>
      )}
    </div>
  );
}
