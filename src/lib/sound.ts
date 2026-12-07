/*
 * So amb Web Audio (sense fitxers): la tonada de «Caga, tió» en bucle continu, fluixeta, amb so 8-bit
 * (com una consola antiga), i efectes (cop de pal, caca que cau, regal que s'obre).
 * Els navegadors no deixen sonar res fins al primer toc: arrenca tan aviat com poden.
 *
 * Com un videojoc 8-bit: melodia amb ona quadrada estreta (pols del 25 %) picada i sense adorns, baix amb ona
 * triangular i un cascavell de soroll molt fluix a contratemps.
 *
 * MELODY: [nota MIDI, durada en corxeres]. 0 = silenci. Retoca-la aquí si cal afinar la tonada.
 */
type Note = readonly [number, number];

/*
 * Transcrit del tarareig de referència (Tio2.m4a), en Sol major. Cada línia és un compàs de 8 corxeres.
 * Les notes de pas que es lliscaven en cantar s'han deixat com a notes netes.
 */
const D = 74, E = 76, Fs = 78, G = 79, A = 81;
const MELODY: Note[] = [
  [G, 2], [G, 1], [A, 1], [G, 2], [0, 2], //                 Ca-ga ti-ó,
  [G, 1], [G, 1], [G, 1], [G, 1], [A, 1], [G, 3], //          a-met-lles i tor-ró,
  [D, 1], [E, 1], [G, 1], [G, 1], [G, 1], [A, 1], [G, 2], //  no ca-guis a-ren-ga-des,
  [D, 1], [E, 1], [G, 1], [G, 1], [G, 1], [A, 1], [G, 2], //  que són mas-sa sa-la-des,   (igual que l'anterior)
  [G, 2], [G, 1], [Fs, 1], [E, 2], [D, 2], //                 ca-ga tor-rons,             (baixa)
  [D, 1], [E, 1], [Fs, 1], [A, 1], [G, 4], //                 que són més bons!           (puja i acaba a casa)
  [0, 4], [D, 1], [E, 1], [Fs, 2], //                         (respira i torna a començar)
];

/** Acord de cada mig compàs (4 corxeres): fonamental MIDI del baix. */
const CH_G = 43, CH_D = 38;
const CHORDS = [CH_G, CH_G, CH_G, CH_G, CH_G, CH_D, CH_G, CH_G, CH_G, CH_D, CH_D, CH_G, CH_G, CH_D];
/** Bucle, en corxeres (7 compassos). */
const LOOP = 56;

const BPM = 100;
const BEAT = 60 / BPM;
const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicGain: GainNode | null = null;
let pulse: PeriodicWave | null = null;
let noise: AudioBuffer | null = null;
let timer: number | null = null;
let playing = false;
let enabled = (() => {
  try {
    return localStorage.getItem('tio:sound') !== 'off';
  } catch {
    return true;
  }
})();
const listeners = new Set<(on: boolean) => void>();

function ensure(): AudioContext | null {
  if (ctx) return ctx;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = enabled ? 1 : 0;
  master.connect(ctx.destination);
  musicGain = ctx.createGain();
  musicGain.gain.value = 0.05; // fluixet
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 5000; // treu només l'aspror més aguda de l'ona quadrada
  musicGain.connect(lp).connect(master);
  return ctx;
}

/** Ona de pols amb cicle de treball `duty` (0.25 = el so típic de consola 8-bit). */
function pulseWave(c: AudioContext, duty = 0.25) {
  const N = 32;
  const re = new Float32Array(N);
  const im = new Float32Array(N);
  for (let n = 1; n < N; n++) {
    re[n] = (2 / (n * Math.PI)) * Math.sin(2 * Math.PI * n * duty);
    im[n] = (2 / (n * Math.PI)) * (1 - Math.cos(2 * Math.PI * n * duty));
  }
  return c.createPeriodicWave(re, im);
}

function tone(freq: number, t: number, dur: number, type: OscillatorType, out: AudioNode, vol = 1) {
  const c = ctx!;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.setValueAtTime(vol, t + dur * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.95);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur);
}

/* Planificador amb marge: programa notes ~1 s per endavant. */
function startMusic() {
  if (playing || !ensure()) return;
  playing = true;
  const c = ctx!;
  const out = musicGain!;
  pulse ??= pulseWave(c, 0.25);
  if (!noise) {
    noise = c.createBuffer(1, Math.floor(c.sampleRate * 0.2), c.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const E8 = BEAT / 2; // durada d'una corxera
  const t0 = c.currentTime + 0.1;

  /** Volum per esglaons, com les consoles (que només tenien 16 nivells): baixa a salts, no suau. */
  const steps = (g: GainNode, at: number, len: number, levels: number[], every: number) => {
    g.gain.setValueAtTime(0, at);
    levels.forEach((v, k) => {
      if (k * every < len) g.gain.setValueAtTime(v, at + k * every);
    });
    g.gain.setValueAtTime(0, at + len);
  };

  /** Nota de la melodia: ona de pols del 25 % amb volum pla, que s'encén i s'apaga de cop (com un videojoc). */
  const lead = (at: number, f: number, dur: number) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.setPeriodicWave(pulse!);
    o.frequency.value = f;
    const len = dur * 0.8; // notes picades
    steps(g, at, len, [0.42, 0.36], 0.08);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + len + 0.01);
  };

  // Melodia (fa bucle sola, sense aturar-se).
  let mi = 0;
  let mAt = t0;
  const melody = (horizon: number) => {
    while (mAt < horizon) {
      const [n, d] = MELODY[mi];
      const dur = d * E8;
      // Si la pestanya ha estat en segon pla, salta les notes passades en lloc d'amuntegar-les.
      if (n && mAt >= c.currentTime) lead(mAt, midi(n), dur);
      mAt += dur;
      mi = (mi + 1) % MELODY.length;
    }
  };

  /** Triangle del baix (el «baix» de les consoles). */
  const tri = (at: number, f: number, dur: number) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'triangle';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.6, at);
    g.gain.setValueAtTime(0.6, at + dur * 0.8);
    g.gain.linearRampToValueAtTime(0, at + dur);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + dur + 0.02);
  };

  /** Picarol: un «tss» de soroll agut i curtíssim. */
  const jingle = (at: number, vol: number) => {
    const s = c.createBufferSource();
    s.buffer = noise;
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7000;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.06);
    s.connect(hp).connect(g).connect(out);
    s.start(at);
    s.stop(at + 0.08);
  };

  // Baix i picarol, per corxeres.
  let step = 0;
  const rhythm = (horizon: number) => {
    while (t0 + step * E8 < horizon) {
      const at = t0 + step * E8;
      const i = step % LOOP; // corxera dins el bucle
      step++;
      if (at < c.currentTime) continue;
      const pos = i % 8; // corxera dins el compàs
      const root = CHORDS[Math.floor(i / 4)];
      // Baix de videojoc a cada temps: fonamental i la mateixa una octava amunt, curtet («um-pa»).
      if (pos % 2 === 0) tri(at, midi(pos % 4 === 0 ? root : root + 12), BEAT * 0.45);
      // Cascavell curt a contratemps, fluix.
      else jingle(at, 0.14);
    }
  };

  const tick = () => {
    const horizon = c.currentTime + 1.2;
    melody(horizon);
    rhythm(horizon);
  };
  tick();
  timer = window.setInterval(tick, 250);
}

function stopMusic() {
  playing = false;
  if (timer) window.clearInterval(timer);
  timer = null;
}

/** Crida-ho des d'un gest de l'usuari (tap/clic). Engega l'àudio si el so està activat. */
export function unlockAudio() {
  const c = ensure();
  if (!c) return;
  if (c.state === 'suspended') void c.resume();
  // Dins el simulador de la pantalla d'enviar (iframe) només sonen els efectes: la música és la de la pàgina.
  if (enabled && window.self === window.top) startMusic();
}

/** L'àudio ja sona (el navegador l'ha deixat arrencar). */
export function audioRunning() {
  return ctx?.state === 'running';
}

export function isSoundOn() {
  return enabled;
}

export function setSound(on: boolean) {
  enabled = on;
  try {
    localStorage.setItem('tio:sound', on ? 'on' : 'off');
  } catch {
    /* ignora */
  }
  if (on) unlockAudio();
  if (master && ctx) master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.05);
  if (!on) stopMusic();
  listeners.forEach((f) => f(on));
}

export function onSoundChange(f: (on: boolean) => void) {
  listeners.add(f);
  return () => listeners.delete(f);
}

/* ---------- Efectes ---------- */

const sfxOut = () => (ensure() && enabled ? master : null);

/** Cop de pal: un «toc» greu i curt. */
export function sfxHit() {
  const out = sfxOut();
  if (!out || !ctx) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'square';
  o.frequency.setValueAtTime(220, t);
  o.frequency.exponentialRampToValueAtTime(60, t + 0.12);
  g.gain.setValueAtTime(0.12, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + 0.15);
}

/** Alguna cosa que cau: «plop» ascendent. */
export function sfxPlop() {
  const out = sfxOut();
  if (!out || !ctx) return;
  const t = ctx.currentTime + 0.05;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(300, t);
  o.frequency.exponentialRampToValueAtTime(900, t + 0.09);
  g.gain.setValueAtTime(0.1, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + 0.13);
}

/** Arpegi alegre (regal que surt / s'obre). */
export function sfxTada() {
  const out = sfxOut();
  if (!out || !ctx) return;
  const t = ctx.currentTime;
  [72, 76, 79, 84].forEach((n, i) => tone(midi(n), t + i * 0.09, 0.22, 'square', out, 0.06));
}
