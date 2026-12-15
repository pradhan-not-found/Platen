"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTypeSound } from "@/lib/useTypeSound";
import { countWords } from "@/lib/words";
import { isDesktopApp } from "@/lib/download";
import { shareStory } from "@/lib/story";
import "./mobile.css";

const LIMIT = 3000;
const STORE = "platen:page";
const PREFS = "platen:prefs";

type Prefs = { theme: "dark" | "light"; light: number; spread: number; reach: number; sound: boolean };
const DEFAULTS: Prefs = { theme: "dark", light: 0.55, spread: 120, reach: 210, sound: true };

const fmt = (n: number) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const lightLabel = (v: number) => (v < 0.34 ? "Low" : v < 0.67 ? "Mid" : "High");

export default function MobileTypewriter({ framed = false }: { framed?: boolean }) {
  const [text, setText] = useState("");
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const [ready, setReady] = useState(false);
  const [headX, setHeadX] = useState(40);
  const [strike, setStrike] = useState(0);
  const [returning, setReturning] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [vh, setVh] = useState<number | null>(null);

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
    } catch {}
    setReady(true);
    if (!window.matchMedia("(pointer: coarse)").matches) inputRef.current?.focus();
    // the desktop app bundles every file already; the offline worker is only for browsers
    if ("serviceWorker" in navigator && !isDesktopApp()) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(STORE, text);
  }, [text, ready]);
  useEffect(() => {
    if (ready) localStorage.setItem(PREFS, JSON.stringify(prefs));
  }, [prefs, ready]);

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

  return (
    <div className={`m-app ${dark ? "is-dark" : "is-light"} ${framed ? "is-framed" : ""}`} style={vh ? { height: vh } : undefined}>
      <header className="m-top">
        <a href="/" className="m-icon" aria-label="Back to Platen">
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
        </a>
        <div className="m-count" aria-live="polite">
          <span>
            {fmt(words)} {words === 1 ? "word" : "words"}
          </span>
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
        onPointerDown={() => {
          ensure();
          window.setTimeout(() => inputRef.current?.focus(), 0);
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
            {text}
            <span ref={caretRef} className="m-caret" />
            {empty && <span className="m-ghost">Begin here.</span>}
          </div>
        </div>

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

      <section className="m-dials" aria-label="Lamp settings">
        <Dial label="Light" value={lightLabel(prefs.light)} min={0} max={1} step={0.01} v={prefs.light} on={(v) => set("light", v)} disabled={!dark} />
        <Dial label="Spread" value={`${prefs.spread}°`} min={60} max={180} step={1} v={prefs.spread} on={(v) => set("spread", v)} disabled={!dark} />
        <Dial label="Reach" value={`${prefs.reach}`} min={120} max={320} step={1} v={prefs.reach} on={(v) => set("reach", v)} disabled={!dark} />
        <div className="m-toggles">
          <button className="m-round" onClick={() => set("sound", !prefs.sound)} aria-pressed={prefs.sound} aria-label={prefs.sound ? "Mute keys" : "Key sounds on"}>
            <svg viewBox="0 0 24 24" aria-hidden>
              {prefs.sound ? <path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6" /> : <path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6" />}
            </svg>
          </button>
          <button className="m-round" onClick={() => set("theme", dark ? "light" : "dark")} aria-label={dark ? "Daylight sheet" : "Night sheet"}>
            <svg viewBox="0 0 24 24" aria-hidden>
              <circle cx="12" cy="12" r="4.5" />
              <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
              {dark && <path d="M9 15l6-6" />}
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
