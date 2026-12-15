"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTypeSound } from "@/lib/useTypeSound";
import { isDesktopApp } from "@/lib/download";
import { shareStory } from "@/lib/story";
import "./mobile.css";

const LIMIT = 3000;
const STORE = "platen:page";
const PREFS = "platen:prefs";
const SPLASHED = "platen:splashed";

type Prefs = { sound: boolean };
const DEFAULTS: Prefs = { sound: true };

const fmt = (n: number) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/**
 * The phone app: a red opening card with the wordmark, then one sheet of textured paper to write on.
 * The page is kept on the device; Share turns it into a paper story card.
 */
export default function MobileTypewriter({ framed = false }: { framed?: boolean }) {
  const [text, setText] = useState("");
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const [ready, setReady] = useState(false);
  const [splash, setSplash] = useState<"in" | "out" | "gone">("in");
  const [toast, setToast] = useState<string | null>(null);
  const [vh, setVh] = useState<number | null>(null);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { click, bell, ensure } = useTypeSound(prefs.sound);

  /* restore + persist */
  useEffect(() => {
    try {
      setText(localStorage.getItem(STORE) ?? "");
      const p = localStorage.getItem(PREFS);
      if (p) setPrefs({ ...DEFAULTS, ...JSON.parse(p) });
    } catch {}
    setReady(true);
    // the desktop app bundles every file already; the offline worker is only for browsers
    if ("serviceWorker" in navigator && !isDesktopApp()) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(STORE, text);
  }, [text, ready]);
  useEffect(() => {
    if (ready) localStorage.setItem(PREFS, JSON.stringify(prefs));
  }, [prefs, ready]);

  /* opening card: once per launch */
  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SPLASHED) === "1";
      sessionStorage.setItem(SPLASHED, "1");
    } catch {}
    if (seen) {
      setSplash("gone");
      return;
    }
    const a = window.setTimeout(() => setSplash("out"), 1500);
    const b = window.setTimeout(() => setSplash("gone"), 2100);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, []);

  /* follow the visual viewport so the page stays above the on-screen keyboard */
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const on = () => {
      setVh(vv.height < window.innerHeight - 40 ? vv.height : null);
      window.scrollTo(0, 0);
    };
    on();
    vv.addEventListener("resize", on);
    return () => vv.removeEventListener("resize", on);
  }, []);

  const flash = (m: string) => {
    setToast(m);
    window.setTimeout(() => setToast(null), 1600);
  };

  const hit = useCallback(
    (key: string) => {
      if (key === "Enter") bell();
      else click(key === " ");
      if (navigator.vibrate) navigator.vibrate(5);
    },
    [bell, click],
  );

  // share as a story card: textured paper, the words centred, "platen." at the foot
  const share = async () => {
    const body = text.trim();
    if (!body) return flash("Write something first");
    flash("Making your card…");
    try {
      const r = await shareStory({ text: body, name: "platen-letter" });
      if (r === "downloaded") flash("Saved as an image");
    } catch {
      flash("Couldn't make the card");
    }
  };

  const typing = vh !== null;

  return (
    <div className={`np-app ${framed ? "is-framed" : ""} ${typing ? "is-typing" : ""}`} style={vh ? { height: vh } : undefined}>
      <header className="np-top">
        <span className="np-count" aria-live="polite">
          {fmt(text.length)} / {fmt(LIMIT)}
        </span>
        <div className="np-actions">
          <button
            className="np-icon"
            onClick={() => setPrefs((p) => ({ ...p, sound: !p.sound }))}
            aria-pressed={prefs.sound}
            aria-label={prefs.sound ? "Mute keys" : "Key sounds on"}
          >
            <svg viewBox="0 0 24 24" aria-hidden>
              {prefs.sound ? <path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6" /> : <path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6" />}
            </svg>
          </button>
          <button className="np-icon" onClick={share} aria-label="Share" title="Share">
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M12 3v12M8 7l4-4 4 4M6 11H5v9h14v-9h-1" />
            </svg>
          </button>
        </div>
      </header>

      <textarea
        ref={inputRef}
        className="np-page"
        value={text}
        maxLength={LIMIT}
        placeholder="Begin here."
        autoCapitalize="sentences"
        autoCorrect="on"
        spellCheck={false}
        aria-label="Your letter"
        onPointerDown={() => ensure()}
        onKeyDown={(e) => {
          if (e.key.length === 1 || e.key === "Enter" || e.key === "Backspace") hit(e.key);
        }}
        onChange={(e) => {
          const v = e.target.value.slice(0, LIMIT);
          // phone keyboards rarely fire usable keydown events: sound on insertions here
          if (v.length > text.length && (e.nativeEvent as InputEvent).isComposing !== true && !window.matchMedia("(pointer: fine)").matches) {
            hit(v.endsWith("\n") ? "Enter" : v.slice(-1));
          }
          setText(v);
        }}
      />

      <span className="np-mark" aria-hidden />

      {toast && <div className="np-toast">{toast}</div>}

      {splash !== "gone" && (
        <div className={`np-splash ${splash === "out" ? "is-out" : ""}`} aria-hidden>
          <span className="np-splash-word" />
        </div>
      )}
    </div>
  );
}
