"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTypeSound } from "@/lib/useTypeSound";
import { countWords } from "@/lib/words";
import { LETTER, OFFSETS, TOTAL, charAt, typedText } from "@/lib/letter";
import { PH, PW, drawCompose, drawLetter, layoutLetter, makePaperBase } from "@/lib/paper";
import { letterLink, readLetterFromHash, slug, type SharedLetter } from "@/lib/share";
import { makeStory, shareStory } from "@/lib/story";

const KEY_ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
const BAR_COUNT = 40;
const COMPOSE_MAX = 1400;
const WINDOW_H = 900;
const TYPE_LINE = WINDOW_H - 100; // caret baseline sits just above the paper bail

function delayFor(ch: string | undefined) {
  if (ch === undefined) return 900;
  let d = 40 + Math.random() * 55;
  if (ch === " ") d += 20;
  if (",;:".includes(ch)) d += 160;
  if (".!?—".includes(ch)) d += 340;
  if (ch === "\n") d += 500;
  return d;
}

const barFor = (ch: string) => (ch.toUpperCase().charCodeAt(0) * 7) % BAR_COUNT;
const isTouch = () => window.matchMedia("(pointer: coarse)").matches;

export default function Typewriter({ blank = false }: { blank?: boolean }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const [mode, setMode] = useState<"letter" | "compose">("letter");
  const [count, setCount] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [compose, setCompose] = useState("");
  const [feed, setFeed] = useState(0);
  const [scale, setScale] = useState(0.8);
  const [pressed, setPressed] = useState<string | null>(null);
  const [strike, setStrike] = useState(0);
  const [sound, setSound] = useState(true);
  const [hint, setHint] = useState(true);
  const [to, setTo] = useState("");
  const [from, setFrom] = useState("");
  const [sendOpen, setSendOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [received, setReceived] = useState<SharedLetter | null>(null);
  const [script, setScript] = useState<string | null>(null);
  const { key: keySound, back, bell, ensure } = useTypeSound(sound);

  const done = mode === "letter" && count >= TOTAL;

  /* ---- boot: prefs, reduced motion, received letter, start when visible ---- */
  const reduced = useRef(false);
  useEffect(() => {
    const s = localStorage.getItem("platen:sound");
    if (s !== null) setSound(s === "1");
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const shared = readLetterFromHash();
    if (shared) {
      setReceived(shared);
      setTo(shared.to ?? "");
      setFrom(shared.from ?? "");
      setMode("compose");
      setHint(false);
      return;
    }
    if (blank) {
      // /write: a fresh sheet, straight to typing
      setMode("compose");
      setHint(false);
      if (window.matchMedia("(pointer: coarse)").matches) inputRef.current?.focus();
      return;
    }
    if (reduced.current) {
      setCount(TOTAL);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setPlaying(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    if (panelRef.current) io.observe(panelRef.current);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---- keystroke visuals + sound ---- */
  const releaseRef = useRef<number | undefined>(undefined);
  const press = useCallback(
    (ch: string) => {
      const id = ch === " " ? "SPACE" : ch === "\n" ? "ENTER" : ch.toUpperCase();
      setPressed(id);
      setStrike((s) => s + 1);
      window.clearTimeout(releaseRef.current);
      releaseRef.current = window.setTimeout(() => setPressed(null), 95);
      keySound(ch);
    },
    [keySound],
  );

  /* ---- auto-typing the sample letter ---- */
  useEffect(() => {
    if (mode !== "letter" || !playing || count >= TOTAL) return;
    const next = charAt(count);
    const t = window.setTimeout(() => {
      const ch = charAt(count);
      if (ch === undefined) bell();
      else press(ch);
      setCount((c) => c + 1);
    }, count === 0 ? 700 : delayFor(next));
    return () => window.clearTimeout(t);
  }, [count, mode, playing, press, bell]);

  /* ---- playback of a received letter ---- */
  useEffect(() => {
    if (!script || mode !== "compose" || compose.length >= script.length) return;
    const ch = script[compose.length];
    const t = window.setTimeout(() => {
      press(ch);
      setCompose(script.slice(0, compose.length + 1));
    }, compose.length === 0 ? 700 : delayFor(ch));
    return () => window.clearTimeout(t);
  }, [script, mode, compose, press]);

  /* ---- typing: one entry point for every input source ---- */
  const type = useCallback(
    (k: string) => {
      ensure();
      setHint(false);
      setScript(null);
      setReceived(null);
      setPlaying(false);
      if (k === "Backspace") {
        back();
        setCompose((c) => (mode === "letter" ? "" : c.slice(0, -1)));
        setMode("compose");
        return;
      }
      const ch = k === "Enter" ? "\n" : k;
      press(ch);
      setCompose((c) => (mode === "letter" ? ch : (c + ch).slice(0, COMPOSE_MAX)));
      setMode("compose");
    },
    [ensure, back, press, mode],
  );

  // physical keyboard: type straight onto the paper from anywhere on the page
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || sendOpen || received) return;
      const t = e.target as HTMLElement | null;
      if (t && (t === inputRef.current || t.closest("input, textarea, select, [contenteditable='true']"))) return;
      // Enter still presses a focused button; Space always types (a clicked button keeps focus, so let go of it)
      if (t && t.closest("button, a")) {
        if (e.key === "Enter") return;
        if (e.key === " ") (t as HTMLElement).blur();
      }
      if (e.key.length === 1 || e.key === "Enter" || e.key === "Backspace") {
        e.preventDefault();
        type(e.key);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [type, sendOpen, received]);

  // other parts of the page can start a fresh sheet
  useEffect(() => {
    const on = () => startCompose();
    window.addEventListener("platen:compose", on);
    return () => window.removeEventListener("platen:compose", on);
  });

  /* ---- paper feed: keep the typing line at the platen ---- */
  useLayoutEffect(() => {
    const c = caretRef.current;
    if (!c) return;
    // measure from the sheet itself: the jiggle wrapper sometimes becomes the offset parent mid-animation
    const sheet = c.closest(".paper");
    let y = c.offsetTop;
    let el = c.offsetParent as HTMLElement | null;
    while (el && el !== sheet) {
      y += el.offsetTop;
      el = el.offsetParent as HTMLElement | null;
    }
    setFeed(y + c.offsetHeight);
  }, [count, compose, mode, to, from]);

  /* ---- fit the machine to its panel ---- */
  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const fit = () => {
      // leave room for the side rail on both sides so controls never overlap the machine
      const rail = 24;
      setScale(Math.max(0.36, Math.min(1, (el.clientWidth - rail) / 800, el.clientHeight / 860)));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* ---- keystroke settle: the machine never follows the pointer, it only answers the keys ---- */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || reduced.current) return;
    let kick = 0,
      raf = 0;
    const loop = () => {
      kick *= 0.8;
      stage.style.setProperty("--kz", `${(-kick * 3).toFixed(2)}px`);
      stage.style.setProperty("--rx", `${(8 + kick * 0.5).toFixed(3)}deg`);
      raf = kick > 0.01 ? requestAnimationFrame(loop) : 0;
    };
    const bump = (n: number) => {
      kick = Math.min(1.2, kick + n);
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key.length === 1 || e.key === "Backspace") bump(0.6);
      else if (e.key === "Enter") bump(1.2);
    };
    const onInput = () => bump(0.6);
    window.addEventListener("keydown", onKey);
    document.addEventListener("input", onInput, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("input", onInput, true);
    };
  }, []);

  /* ---- controls ---- */
  const replay = () => {
    ensure();
    setScript(null);
    setMode("letter");
    setCount(0);
    setPlaying(true);
  };
  const skip = () => {
    setMode("letter");
    setCount(TOTAL);
  };
  function startCompose() {
    ensure();
    setHint(false);
    setScript(null);
    if (mode === "letter") setCompose("");
    setMode("compose");
    setPlaying(false);
    if (isTouch()) inputRef.current?.focus();
  }
  const toggleSound = () => {
    ensure();
    setSound((s) => {
      localStorage.setItem("platen:sound", s ? "0" : "1");
      return !s;
    });
  };

  const header = {
    left: to.trim() ? `for ${to.trim()}` : "platen.1964",
    right: from.trim() ? `from ${from.trim()}` : "boring office",
  };

  /* ---- send ---- */
  const sheetText = () => (mode === "compose" ? compose : LETTER.map((l) => l.text).join("\n\n"));
  const sendLink = () => letterLink({ text: sheetText(), to, from });
  const copyLink = async () => {
    await navigator.clipboard.writeText(sendLink());
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };
  const shareLink = async () => {
    const title = to ? `A letter for ${to}` : "A letter for you";
    try {
      if (navigator.share) await navigator.share({ title, text: `${title}${from ? `, from ${from}` : ""}. Typed on Platen.`, url: sendLink() });
      else await copyLink();
    } catch {}
  };
  const downloadPng = () => {
    // /write: save the clean paper card (no heading), the same image as the story
    if (blank) {
      const a = document.createElement("a");
      makeStory({ text: sheetText(), from }).then((b) => {
        a.href = URL.createObjectURL(b);
        a.download = `platen-${slug(to ? `letter for ${to}` : "letter")}.png`;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      });
      return;
    }
    const c = document.createElement("canvas");
    c.width = PW;
    c.height = PH;
    const g = c.getContext("2d")!;
    const base = makePaperBase(header.left, header.right);
    if (mode === "compose") drawCompose(g, base, compose);
    else drawLetter(g, base, layoutLetter(g), count, false);
    c.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = `platen-${slug(to ? `letter for ${to}` : "letter")}.png`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, "image/png");
  };
  const [storyBusy, setStoryBusy] = useState(false);
  const shareAsStory = async () => {
    setStoryBusy(true);
    try {
      await shareStory({ text: sheetText(), from, name: `platen-${slug(to ? `for ${to}` : "story")}` });
    } finally {
      setStoryBusy(false);
    }
  };
  const openReceived = () => {
    if (!received) return;
    ensure();
    setScript(received.text);
    setCompose("");
    setReceived(null);
    history.replaceState(null, "", window.location.pathname);
  };

  /* ---- paper body ---- */
  const body = useMemo(() => {
    if (mode === "compose") {
      return (
        <p className="tw-compose">
          {compose}
          <span ref={caretRef} className="tw-caret" />
        </p>
      );
    }
    const items: React.ReactNode[] = [];
    const caretIdx =
      count >= TOTAL ? LETTER.length - 1 : LETTER.findIndex((_, i) => count >= OFFSETS[i] && count <= OFFSETS[i] + LETTER[i].text.length);
    LETTER.forEach((seg, i) => {
      if (count < OFFSETS[i]) return;
      const shown = seg.text.slice(0, count - OFFSETS[i]);
      const caret = i === caretIdx ? <span ref={caretRef} className="tw-caret" /> : null;
      const cls = seg.kind === "sign" ? "tw-sign" : seg.kind === "memo" ? "tw-memo" : seg.kind === "closing" ? "tw-closing" : undefined;
      const Tag = seg.kind === "sign" || seg.kind === "memo" ? "div" : "p";
      items.push(
        <Tag key={i} className={cls}>
          {shown}
          {caret}
        </Tag>,
      );
    });
    return items;
  }, [mode, compose, count]);

  const activeBar = pressed && pressed !== "SPACE" && pressed !== "ENTER" ? barFor(pressed) : -1;
  const words = useMemo(() => countWords(mode === "compose" ? compose : typedText(count)), [mode, compose, count]);
  const paperY = TYPE_LINE - feed - (done ? 40 : 0);

  const panel = (
    <section className="panel" ref={panelRef} id="machine" aria-label="Platen typewriter">
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
        <filter id="ctl-ink" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="3" />
          <feDisplacementMap in="SourceGraphic" scale="1.1" />
        </filter>
      </svg>
      <div className="scene" style={{ ["--s" as string]: scale }}>
        <div className="stage" ref={stageRef}>
          <div className="paper-window" style={{ height: WINDOW_H }}>
            <div
              className={`paper ${mode === "compose" ? "is-compose" : ""}`}
              style={{ transform: `translateY(${paperY}px)` }}
              onClick={() => {
                if (isTouch()) {
                  startCompose();
                  inputRef.current?.focus();
                }
              }}
            >
              <div className={`paper-jiggle ${strike % 2 ? "j1" : "j2"}`}>
                {!blank && (
                  <header className="paper-head">
                    <span>{header.left}</span>
                    <span>{header.right}</span>
                  </header>
                )}
                {/* a fresh sheet stands tall above the bail, like a real one just rolled in */}
                {mode === "compose" && <div className="paper-lift" aria-hidden />}
                <div className="paper-body">{body}</div>
              </div>
            </div>
          </div>

          <div className="machine" aria-hidden>
            <div className="carriage">
              <div className="carriage-back" />
              <div className="knob knob-l" />
              <div className="knob knob-r" />
              <div className="platen" />
            </div>
            <div className="bail">
              <span className="bail-roller" style={{ left: "26%" }} />
              <span className="bail-roller" style={{ left: "70%" }} />
            </div>
            <div className="body">
              <div className="body-shell" />
              <div className="basket">
                <div className="basket-floor" />
                {Array.from({ length: BAR_COUNT }, (_, i) => (
                  <span
                    key={i}
                    className={`typebar ${i === activeBar ? "is-strike" : ""}`}
                    style={{ ["--t" as string]: `${-68 + (136 * i) / (BAR_COUNT - 1)}deg` }}
                  />
                ))}
                <span className="type-guide" />
              </div>
              <div className="brand">PLATEN</div>
            </div>
            <div className="keyboard">
              <div className="keywell">
                {KEY_ROWS.map((row) => (
                  <div className="keyrow" key={row}>
                    {row.split("").map((k) => (
                      <span key={k} className={`key ${pressed === k ? "is-down" : ""}`}>
                        <span className="key-cap">{k}</span>
                      </span>
                    ))}
                  </div>
                ))}
                <div className="keyrow">
                  <span className={`key key-space ${pressed === "SPACE" ? "is-down" : ""}`}>
                    <span className="key-cap" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <textarea
        ref={inputRef}
        className="sr-input"
        value={compose}
        maxLength={COMPOSE_MAX}
        aria-label="Type on the paper"
        autoCapitalize="sentences"
        onChange={(e) => {
          const v = e.target.value.slice(0, COMPOSE_MAX);
          if (v.length > compose.length) press(v.endsWith("\n") ? "\n" : v.slice(-1));
          else if (v.length < compose.length) back();
          setScript(null);
          setMode("compose");
          setPlaying(false);
          setHint(false);
          setCompose(v);
        }}
      />


      <div className="controls" role="toolbar" aria-label="Typewriter controls">
        <span className="ctl-words" aria-live="polite" aria-label={`${words} ${words === 1 ? "word" : "words"}`} title="Words">
          {words}
        </span>
        <span className="ctl-sep" />
        <button className="ctl-icon" onClick={toggleSound} aria-pressed={sound} aria-label={sound ? "Mute" : "Unmute"} title={sound ? "Mute" : "Unmute"}>
          {sound ? (
            <Icon d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />
          ) : (
            <Icon d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6" />
          )}
        </button>
        {/* on /write the send mark lives on the letter instead */}
        {!blank && (
          <button className="ctl-icon ctl-send" onClick={() => setSendOpen(true)} aria-label="Share" title="Share">
            <Icon d="M12 3v12M8 7l4-4 4 4M6 11H5v9h14v-9h-1" />
          </button>
        )}
      </div>

      {received && (
        <div className="overlay" role="dialog" aria-label="You have a letter">
          <div className="card envelope-card">
            <span className="seal">P</span>
            <p className="caps">Delivered by Platen</p>
            <h2>
              A letter
              {received.to ? (
                <>
                  {" "}
                  for <em>{received.to}</em>
                </>
              ) : (
                " for you"
              )}
            </h2>
            {received.from && <p className="envelope-from">from {received.from}</p>}
            <button className="glass-btn" onClick={openReceived}>
              Open the letter
            </button>
            <p className="card-note">Sound on. It types itself, one key at a time.</p>
          </div>
        </div>
      )}

      {sendOpen &&
        createPortal(
        <div className="overlay" onClick={() => setSendOpen(false)}>
          <div className="card send" role="dialog" aria-label="Send this letter" onClick={(e) => e.stopPropagation()}>
            <header className="send-head">
              <p className="caps">Send this letter</p>
              <button className="send-x" onClick={() => setSendOpen(false)} aria-label="Close">
                <Icon d="M6 6l12 12M18 6L6 18" />
              </button>
            </header>
            <label className="field">
              <span>To</span>
              <input value={to} onChange={(e) => setTo(e.target.value.slice(0, 40))} placeholder="Their name" autoFocus />
            </label>
            <label className="field">
              <span>From</span>
              <input value={from} onChange={(e) => setFrom(e.target.value.slice(0, 40))} placeholder="Your name" />
            </label>
            <p className="card-note">They open the link and watch your letter type itself out, key by key. The words live only inside the link.</p>
            <div className="send-actions">
              <button className="text-btn" onClick={shareLink}>
                Share link
              </button>
              <button className="text-btn" onClick={copyLink}>
                {copied ? "Copied" : "Copy link"}
              </button>
              <button className="text-btn" onClick={shareAsStory} disabled={storyBusy}>
                Share as story
              </button>
              <button className="text-btn" onClick={downloadPng}>
                Download sheet
              </button>
            </div>
          </div>
        </div>,
          document.body,
        )}
    </section>
  );

  if (!blank) return panel;

  /* /write: the machine (2) beside a live preview of the letter as it will arrive (1) */
  const preview = sheetText();
  return (
    <div className="write-grid">
      {panel}
      <aside className="preview" aria-label="Your letter">
        <div className="pc-tools">
          <button className="pc-icon" onClick={() => setSendOpen(true)} aria-label="Send" title="Send">
            <Icon d="M12 3v12M8 7l4-4 4 4M6 11H5v9h14v-9h-1" />
          </button>
        </div>
        <div className="preview-scroll">
          <div className="pc-body">{preview}</div>
          {from.trim() && preview && <p className="pc-sign">— {from.trim()}</p>}
        </div>
        <span className="pc-mark" aria-label="platen." />
      </aside>
    </div>
  );
}

function Icon({ d }: { d: string }) {
  // heavy, rounded strokes with a faint ink wobble: drawn to sit with the typewriter lettering
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <g filter="url(#ctl-ink)">
        <path d={d} />
      </g>
    </svg>
  );
}
