"use client";

import { useCallback, useEffect, useRef } from "react";

/* ------------------------------------------------------------------
   Typewriter sound engine. Plays the real recordings in
   /public/sounds when present; otherwise each keystroke is
   synthesized, layered like a real machine:
     key travel click → typebar strike (clack + body thump + metal tick)
     → escapement tick.  Space is a dull thunk, Return is a ratchet
   zip with a bell. Everything is slightly randomized and sent through
   a small generated "room" reverb.
   ------------------------------------------------------------------ */

type Samples = { key: AudioBuffer[]; space?: AudioBuffer; ret?: AudioBuffer; bell?: AudioBuffer; back?: AudioBuffer };

type Engine = {
  ctx: AudioContext;
  out: GainNode;
  room: GainNode;
  noise: AudioBuffer;
  samples: Samples;
};

/* Optional real recordings in /public/sounds (see README there).
   Missing files are fine: synthesis is used instead. */
async function loadSamples(ctx: AudioContext, into: Samples) {
  const get = async (name: string) => {
    try {
      const r = await fetch(`/sounds/${name}`);
      if (!r.ok) return undefined;
      return await ctx.decodeAudioData(await r.arrayBuffer());
    } catch {
      return undefined;
    }
  };
  const first = await get("key-1.mp3");
  if (!first) return;
  into.key.push(first);
  for (let i = 2; i <= 8; i++) {
    const b = await get(`key-${i}.mp3`);
    if (!b) break;
    into.key.push(b);
  }
  [into.space, into.ret, into.bell, into.back] = await Promise.all([get("space.mp3"), get("return.mp3"), get("bell.mp3"), get("backspace.mp3")]);
}

function sample(e: Engine, buf: AudioBuffer, gain = 1, wet = 0.22) {
  const src = e.ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = jit(1, 0.025);
  const g = e.ctx.createGain();
  g.gain.value = jit(gain, 0.12);
  src.connect(g);
  send(e, g, wet);
  src.start();
}

let shared: Engine | null = null;

function makeEngine(): Engine {
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx({ latencyHint: "interactive" });

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.knee.value = 8;
  comp.ratio.value = 4;
  comp.attack.value = 0.002;
  comp.release.value = 0.12;
  comp.connect(ctx.destination);

  const out = ctx.createGain();
  out.gain.value = 0.9;
  out.connect(comp);

  // small wooden room: decaying stereo noise impulse
  const len = Math.floor(ctx.sampleRate * 0.45);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
  }
  const conv = ctx.createConvolver();
  conv.buffer = ir;
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 3800;
  const room = ctx.createGain();
  room.gain.value = 0.22;
  room.connect(conv).connect(tone).connect(comp);

  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  const samples: Samples = { key: [] };
  void loadSamples(ctx, samples);
  return { ctx, out, room, noise, samples };
}

const jit = (v: number, amt = 0.12) => v * (1 + (Math.random() * 2 - 1) * amt);

function send(e: Engine, node: AudioNode, wet = 1) {
  node.connect(e.out);
  if (wet > 0) {
    const g = e.ctx.createGain();
    g.gain.value = wet;
    node.connect(g).connect(e.room);
  }
}

/** filtered noise burst */
function burst(e: Engine, t: number, o: { type: BiquadFilterType; freq: number; q?: number; gain: number; dur: number; attack?: number; wet?: number }) {
  const src = e.ctx.createBufferSource();
  src.buffer = e.noise;
  const f = e.ctx.createBiquadFilter();
  f.type = o.type;
  f.frequency.value = o.freq;
  f.Q.value = o.q ?? 1;
  const g = e.ctx.createGain();
  const a = o.attack ?? 0.0008;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.gain, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + o.dur);
  src.connect(f).connect(g);
  send(e, g, o.wet ?? 1);
  src.start(t, Math.random() * 0.8);
  src.stop(t + a + o.dur + 0.02);
}

/** pitched transient (body thump / metal ring) */
function tone(e: Engine, t: number, o: { type: OscillatorType; from: number; to?: number; gain: number; dur: number; wet?: number }) {
  const osc = e.ctx.createOscillator();
  osc.type = o.type;
  osc.frequency.setValueAtTime(o.from, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + o.dur * 0.7);
  const g = e.ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.gain, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
  osc.connect(g);
  send(e, g, o.wet ?? 1);
  osc.start(t);
  osc.stop(t + o.dur + 0.02);
}

function playStrike(e: Engine, heavy: boolean) {
  const k = e.samples.key;
  if (k.length) return sample(e, k[Math.floor(Math.random() * k.length)], heavy ? 1.1 : 0.95);
  const t = e.ctx.currentTime + 0.004;
  const v = heavy ? 1.15 : 1;
  // 1. key travel
  burst(e, t, { type: "bandpass", freq: jit(3200), q: 1.4, gain: jit(0.18), dur: 0.008, wet: 0.2 });
  // 2. typebar hits the platen
  const s = t + jit(0.014, 0.25);
  burst(e, s, { type: "highpass", freq: jit(1100), q: 0.7, gain: jit(0.95 * v), dur: jit(0.028) });
  burst(e, s, { type: "peaking" as BiquadFilterType, freq: jit(2600), q: 1, gain: jit(0.35 * v), dur: 0.05 });
  tone(e, s, { type: "sine", from: jit(190), to: jit(85), gain: jit(0.55 * v), dur: 0.07, wet: 0.5 });
  tone(e, s, { type: "triangle", from: jit(4300, 0.08), gain: jit(0.05), dur: 0.03, wet: 0.6 });
  // 3. escapement advances the carriage
  burst(e, s + jit(0.034, 0.2), { type: "bandpass", freq: jit(6200), q: 2, gain: jit(0.12), dur: 0.006, wet: 0.3 });
}

function playSpace(e: Engine) {
  if (e.samples.space) return sample(e, e.samples.space, 0.9);
  const t = e.ctx.currentTime + 0.004;
  burst(e, t, { type: "lowpass", freq: jit(900), q: 0.8, gain: jit(0.55), dur: 0.05 });
  tone(e, t, { type: "sine", from: jit(140), to: 70, gain: jit(0.45), dur: 0.08, wet: 0.4 });
  burst(e, t + 0.03, { type: "bandpass", freq: jit(5600), q: 2, gain: jit(0.14), dur: 0.006 });
}

function playBack(e: Engine) {
  if (e.samples.back) return sample(e, e.samples.back, 0.8);
  const t = e.ctx.currentTime + 0.004;
  burst(e, t, { type: "bandpass", freq: jit(2400), q: 1.2, gain: jit(0.35), dur: 0.02 });
  tone(e, t, { type: "sine", from: 160, to: 90, gain: 0.25, dur: 0.05 });
}

function playBell(e: Engine, at = 0) {
  if (e.samples.bell) return sample(e, e.samples.bell, 0.7, 0.4);
  const t = e.ctx.currentTime + 0.004 + at;
  const f0 = jit(1680, 0.02);
  const partials: [number, number, number][] = [
    [1, 0.16, 1.6],
    [2.76, 0.07, 0.9],
    [5.4, 0.035, 0.5],
    [8.93, 0.015, 0.25],
  ];
  partials.forEach(([m, g, d]) => tone(e, t, { type: "sine", from: f0 * m, gain: g, dur: d, wet: 1.4 }));
  burst(e, t, { type: "highpass", freq: 5000, gain: 0.08, dur: 0.01 });
}

function playReturn(e: Engine) {
  playBell(e);
  if (e.samples.ret) return sample(e, e.samples.ret, 0.9);
  const t0 = e.ctx.currentTime + 0.12;
  // lever + ratchet line-feed
  burst(e, t0, { type: "bandpass", freq: 1800, q: 1, gain: 0.4, dur: 0.03 });
  let t = t0 + 0.05;
  for (let i = 0; i < 9; i++) {
    burst(e, t, { type: "bandpass", freq: jit(2900), q: 3, gain: jit(0.22), dur: 0.005, wet: 0.3 });
    t += 0.016 + i * 0.0015;
  }
  // carriage slide + stop
  burst(e, t0 + 0.06, { type: "bandpass", freq: 700, q: 0.6, gain: 0.22, dur: 0.28, attack: 0.08 });
  burst(e, t + 0.12, { type: "lowpass", freq: 1200, gain: 0.7, dur: 0.05 });
  tone(e, t + 0.12, { type: "sine", from: 120, to: 60, gain: 0.5, dur: 0.1 });
}

export function useTypeSound(enabled: boolean) {
  const on = useRef(enabled);
  useEffect(() => {
    on.current = enabled;
  }, [enabled]);

  const ensure = useCallback(() => {
    if (!shared) shared = makeEngine();
    if (shared.ctx.state === "suspended") void shared.ctx.resume();
    return shared;
  }, []);

  // unlock audio on the first user gesture anywhere
  useEffect(() => {
    const unlock = () => {
      ensure();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [ensure]);

  const ready = () => on.current && shared && shared.ctx.state === "running";

  /** a character: letters/punctuation strike, space thunks */
  const click = useCallback((space = false) => {
    if (!ready()) return;
    if (space) playSpace(shared!);
    else playStrike(shared!, Math.random() < 0.15);
  }, []);
  const key = useCallback((ch: string) => {
    if (!ready()) return;
    if (ch === " ") playSpace(shared!);
    else if (ch === "\n") playReturn(shared!);
    else playStrike(shared!, /[A-Z.,!?]/.test(ch));
  }, []);
  const back = useCallback(() => {
    if (ready()) playBack(shared!);
  }, []);
  /** carriage return with bell */
  const bell = useCallback(() => {
    if (ready()) playReturn(shared!);
  }, []);
  /** bell only (end of line warning) */
  const ding = useCallback(() => {
    if (ready()) playBell(shared!);
  }, []);

  return { click, key, back, bell, ding, ensure };
}
