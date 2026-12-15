"use client";

import { useState } from "react";
import MobileTypewriter from "./MobileTypewriter";
import { ANDROID_APK } from "@/lib/download";
import InstallButton from "./InstallButton";

/**
 * /app: on a phone it is the app itself (opening card, then the paper page); on a computer it is the
 * page about the app. Both are in the first HTML and CSS picks one, so the app paints at once,
 * before any script runs (an installed web app waits on its splash until the first paint).
 */
export default function AppShell() {
  const [ios, setIos] = useState(false);

  return (
    <>
    <div className="appshell-phone">
      <MobileTypewriter />
    </div>
    <main className="appshell appshell-desktop">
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
    </>
  );
}
