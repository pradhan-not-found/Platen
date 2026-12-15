"use client";

import { useState } from "react";
import { ANDROID_APK } from "@/lib/download";
import InstallButton from "./InstallButton";

/** /app: where to get Platen, on every screen size. The app itself lives at /pad. */
export default function AppShell() {
  const [ios, setIos] = useState(false);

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
            <a href="/pad">Write in the browser</a>
          </nav>
          {ios && (
            <p className="app-note">
              Open Platen in Safari on your iPhone, tap Share, then Add to Home Screen. It opens full-screen, like any app.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
