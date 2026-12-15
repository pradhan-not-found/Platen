"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTypeSound } from "@/lib/useTypeSound";
import { countWords } from "@/lib/words";
import { shareStory } from "@/lib/story";
import "./mobile.css";

const LIMIT = 3000;
const STORE = "platen:page";
const PREFS = "platen:prefs2";
const SPLASHED = "platen:splashed";
const PAGES = "platen:pages";
const NEXT: Record<Theme, Theme> = { light: "white", white: "dark", dark: "light" };
const THEME_NAME: Record<Theme, string> = { light: "Cream sheet", white: "White sheet", dark: "Night, with the lamp" };

type Theme = "light" | "white" | "dark";
type Prefs = { theme: Theme; light: number; spread: number; reach: number; sound: boolean };
const DEFAULTS: Prefs = { theme: "light", light: 0.55, spread: 120, reach: 210, sound: true };

const fmt = (n: number) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const lightLabel = (v: number) => (v < 0.34 ? "Low" : v < 0.67 ? "Mid" : "High");

/**
 * The app (/pad, and what the Android app opens): a red opening card, then the sheet with its steel
 * rod and carriage. Light sheet by day; at night a lamp on the carriage, with its dials.
 */
export default function MobileTypewriter() {
  const [text, setText] = useState("");
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const [ready, setReady] = useState(false);
  const [headX, setHeadX] = useState(40);
  const [strike, setStrike] = useState(0);
  const [returning, setReturning] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [vh, setVh] = useState<number | null>(null);
  const [splash, setSplash] = useState<"in" | "out" | "gone">("in");
  const [native, setNative] = useState(false);
  // where each page starts in the text; a full sheet bends back over the top and a fresh one comes in
  const [pages, setPages] = useState<number[]>([0]);
  const [flip, setFlip] = useState<{ key: number; text: string } | null>(null);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const { click, bell, ensure } = useTypeSound(prefs.sound);

  /* restore + persist */
  useEffect(() => {
    try {
      setText(localStorage.getItem(STORE) ?? "");
      const p = localStorage.getItem(PREFS);
      if (p) setPrefs({ ...DEFAULTS, ...JSON.parse(p) });
      const pg = JSON.parse(localStorage.getItem(PAGES) ?? "[0]");
      if (Array.isArray(pg) && pg.length && pg.every((n) => typeof n === "number")) setPages(pg);
    } catch {}
    setReady(true);
    if (!window.matchMedia("(pointer: coarse)").matches) inputRef.current?.focus();
    // the desktop app bundles every file already; the offline worker is only for browsers
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    setNative(!!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.());
  }, []);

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
    const a = window.setTimeout(() => setSplash("out"), 650);
    const b = window.setTimeout(() => setSplash("gone"), 1000);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(STORE, text);
  }, [text, ready]);
  useEffect(() => {
    if (ready) localStorage.setItem(PREFS, JSON.stringify(prefs));
  }, [prefs, ready]);
  useEffect(() => {
    if (ready) localStorage.setItem(PAGES, JSON.stringify(pages));
  }, [pages, ready]);

  const start = pages[pages.length - 1];

  /* turn the page when the sheet is full; step back a page when it is erased */
  useLayoutEffect(() => {
    const t = textRef.current;
    if (!t || !ready) return;
    if (text.length < start && pages.length > 1) {
      setPages((p) => {
        const kept = p.filter((n) => n <= text.length);
        return kept.length ? kept : [0];
      });
      return;
    }
    if (t.offsetTop < 30 && text.length > start) {
      // carry an unfinished word over to the new page
      const gap = Math.max(text.lastIndexOf(" "), text.lastIndexOf("\n"));
      const cut = gap >= start && text.length - gap < 24 ? gap + 1 : text.length;
      setFlip({ key: Date.now(), text: text.slice(start, cut) });
      setPages((p) => [...p, cut]);
      window.setTimeout(() => setFlip(null), 900);
    }
  }, [text, vh, ready, start, pages.length]);

  /* follow the visual viewport so the sheet stays above the on-screen keyboard */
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

  /* the typing head follows the caret */
  useLayoutEffect(() => {
    const c = caretRef.current;
    const t = textRef.current;
    if (!c || !t) return;
    setHeadX(t.offsetLeft + c.offsetLeft);
  }, [text, vh]);

  const hit = useCallback(
    (key: string) => {
      setStrike((s) => s + 1);
      if (key === "Enter") {
        bell();
        setReturning(true);
        window.setTimeout(() => setReturning(false), 380);
      } else click(key === " ");
      if (navigator.vibrate) navigator.vibrate(6);
    },
    [bell, click],
  );

  // share as a story card: textured paper, the words centred in type, "platen." at the foot
  const share = async () => {
    const body = text.trim();
    if (!body) return flash("Nothing typed yet");
    flash("Making your card…");
    try {
      const r = await shareStory({ text: body, name: "platen-story" });
      if (r === "downloaded") flash("Saved as an image");
    } catch {
      flash("Couldn't make the card");
    }
  };
  const flash = (m: string) => {
    setToast(m);
    window.setTimeout(() => setToast(null), 1600);
  };
  const set = <K extends keyof Prefs>(k: K, v: Prefs[K]) => setPrefs((p) => ({ ...p, [k]: v }));

  const words = countWords(text);
  const empty = text.length === 0;
  const dark = prefs.theme === "dark";
  const pageNo = pages.length;
  const changeTheme = () => {
    const t = NEXT[prefs.theme] ?? "light";
    set("theme", t);
    flash(THEME_NAME[t]);
  };

  return (
    <div className={`m-app ${dark ? "is-dark" : "is-light"} ${prefs.theme === "white" ? "is-white" : ""}`} style={vh ? { height: vh } : undefined}>
      <header className="m-top">
        <a href="/" className={`m-icon ${native ? "is-hidden" : ""}`} aria-label="Back to Platen">
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
        </a>
        <div className="m-count" aria-live="polite">
          <span>
            {fmt(words)} {words === 1 ? "word" : "words"}
          </span>
          {pageNo > 1 && <span className="m-page">page {pageNo}</span>}
          <span className="m-dot" />
          <span>
            {fmt(text.length)} / {fmt(LIMIT)}
          </span>
        </div>
        <button className="m-icon" onClick={share} aria-label="Share page">
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M12 3v12M8 7l4-4 4 4M6 11H5v9h14v-9h-1" />
          </svg>
        </button>
      </header>

      <main
        className="m-stage"
        /* The sheet isn't focusable, so a tap's default action would move focus
           off the hidden textarea and drop the keyboard right after it opens.
           Cancel that default, and focus inside the tap itself so phones
           (iOS especially) treat it as a user gesture and keep the keyboard. */
        onMouseDown={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          ensure();
          if (e.pointerType === "mouse") e.preventDefault();
          inputRef.current?.focus({ preventScroll: true });
        }}
        onClick={() => {
          if (document.activeElement !== inputRef.current) inputRef.current?.focus({ preventScroll: true });
        }}
      >
        <div className="m-sheet">
          {dark && (
            <div
              className="m-beam"
              style={{
                left: headX,
                width: prefs.reach * 2.4,
                height: prefs.reach,
                opacity: 0.35 + prefs.light * 0.65,
                ["--spread" as string]: `${prefs.spread}deg`,
              }}
            />
          )}
          {empty && <p className="m-prompt">Need a first line?</p>}
          <div className="m-text" ref={textRef}>
            {text.slice(start)}
            <span ref={caretRef} className="m-caret" />
            {empty && <span className="m-ghost">Begin here.</span>}
          </div>
        </div>

        {flip && (
          <div key={flip.key} className="m-sheet m-flip" aria-hidden>
            <div className="m-text">{flip.text}</div>
          </div>
        )}

        <div className="m-rod" />
        <div className={`m-head ${strike % 2 ? "s1" : "s2"} ${returning ? "is-return" : ""}`} style={{ transform: `translateX(${headX + 10}px)` }}>
          <span className="m-hammer" />
          <span className="m-spark" />
          <span className="m-box">
            <i className="led led-g" />
            <i className="led led-o" />
            <i className="led" />
          </span>
        </div>
      </main>

      <section className={`m-dials ${dark ? "" : "is-day"}`} aria-label="Lamp settings">
        {dark && (
          <>
        <Dial label="Light" value={lightLabel(prefs.light)} min={0} max={1} step={0.01} v={prefs.light} on={(v) => set("light", v)} disabled={!dark} />
        <Dial label="Spread" value={`${prefs.spread}°`} min={60} max={180} step={1} v={prefs.spread} on={(v) => set("spread", v)} disabled={!dark} />
        <Dial label="Reach" value={`${prefs.reach}`} min={120} max={320} step={1} v={prefs.reach} on={(v) => set("reach", v)} disabled={!dark} />
          </>
        )}
        <div className="m-toggles">
          <button className="m-round" onClick={() => set("sound", !prefs.sound)} aria-pressed={prefs.sound} aria-label={prefs.sound ? "Mute keys" : "Key sounds on"}>
            <svg viewBox="0 0 24 24" aria-hidden>
              {prefs.sound ? <path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6" /> : <path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6" />}
            </svg>
          </button>
          <button className="m-round" onClick={changeTheme} aria-label={`Sheet: ${THEME_NAME[prefs.theme]}. Change colour`} title="Sheet colour">
            <svg viewBox="0 0 24 24" aria-hidden>
              {dark ? (
                <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
              ) : (
                <>
                  <circle cx="12" cy="12" r="4.5" className={prefs.theme === "white" ? "fill" : ""} />
                  <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
                </>
              )}
            </svg>
          </button>
        </div>
      </section>

      <textarea
        ref={inputRef}
        className="m-input"
        value={text}
        maxLength={LIMIT}
        autoCapitalize="sentences"
        autoCorrect="on"
        spellCheck={false}
        aria-label="Type on the page"
        onKeyDown={(e) => {
          if (e.key.length === 1 || e.key === "Enter" || e.key === "Backspace") hit(e.key);
        }}
        onChange={(e) => {
          const v = e.target.value.slice(0, LIMIT);
          // Mobile keyboards often don't fire usable keydown events: sound on insertions here.
          if (v.length > text.length && (e.nativeEvent as InputEvent).isComposing !== true && !window.matchMedia("(pointer: fine)").matches) {
            hit(v.endsWith("\n") ? "Enter" : v.slice(-1));
          }
          setText(v);
        }}
      />

      {toast && <div className="m-toast">{toast}</div>}

      {splash !== "gone" && (
        <div className={`np-splash ${splash === "out" ? "is-out" : ""}`} aria-hidden>
          <span className="np-splash-word" />
        </div>
      )}
    </div>
  );
}

function Dial(props: { label: string; value: string; min: number; max: number; step: number; v: number; on: (v: number) => void; disabled?: boolean }) {
  return (
    <label className={`m-dial ${props.disabled ? "is-off" : ""}`}>
      <span className="m-dial-row">
        <span>{props.label}</span>
        <span>{props.value}</span>
      </span>
      <input type="range" min={props.min} max={props.max} step={props.step} value={props.v} disabled={props.disabled} onChange={(e) => props.on(Number(e.target.value))} />
    </label>
  );
}
