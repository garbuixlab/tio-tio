/*
 * So en 8 bits amb Web Audio (sense fitxers): la tonada de «Caga tió» en bucle, fluixeta,
 * i efectes (cop de pal, caca que cau, regal que s'obre).
 * Els navegadors no deixen sonar res fins al primer toc: arrenca amb el primer gest de l'usuari.
 *
 * MELODY: [nota MIDI, durada en temps]. 0 = silenci. Retoca-la aquí si cal afinar la tonada.
 */
type Note = readonly [number, number];

// Do major, 2/4. «Ca-ga ti-ó, a-met-lles i tor-ró, no ca-guis a-ren-ga-des que són mas-sa sa-la-des, ca-ga tor-rons que són més bons!»
const MELODY: Note[] = [
  // Ca-ga ti-ó
  [67, 0.5], [67, 0.5], [64, 0.5], [67, 0.5],
  // a-met-lles i tor-ró
  [69, 0.5], [69, 0.5], [67, 0.5], [64, 0.5], [67, 1], [0, 1],
  // no ca-guis a-ren-ga-des
  [65, 0.5], [65, 0.5], [65, 0.5], [64, 0.5], [62, 0.5], [62, 0.5], [64, 1],
  // que són mas-sa sa-la-des
  [64, 0.5], [64, 0.5], [64, 0.5], [62, 0.5], [60, 0.5], [60, 0.5], [62, 1],
  // ca-ga tor-rons
  [67, 0.5], [67, 0.5], [69, 0.5], [71, 0.5], [72, 1],
  // que són més bons!
  [71, 0.5], [69, 0.5], [67, 0.5], [64, 0.5], [60, 1.5], [0, 1.5],
];
// Baix: una nota per compàs (2 temps) seguint l'harmonia.
const BASS: Note[] = [
  [48, 2], [53, 1], [48, 1], [43, 2],
  [50, 2], [43, 2], [48, 2], [43, 2],
  [48, 2], [53, 1], [55, 1], [48, 2], [48, 2],
];

const BPM = 108;
const BEAT = 60 / BPM;
const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicGain: GainNode | null = null;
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
  lp.frequency.value = 1600;
  musicGain.connect(lp).connect(master);
  return ctx;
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
  const t0 = c.currentTime + 0.1;
  // Cada pista porta el seu propi cursor (en temps absoluts) i fa bucle per separat.
  const track = (notes: Note[], type: OscillatorType, vol: number, gate: number) => {
    let i = 0;
    let at = t0;
    return (horizon: number) => {
      while (at < horizon) {
        const [n, d] = notes[i];
        // Si la pestanya ha estat en segon pla, salta les notes passades en lloc d'amuntegar-les.
        if (n && at >= c.currentTime) tone(midi(n), at, d * BEAT * gate, type, musicGain!, vol);
        at += d * BEAT;
        i = (i + 1) % notes.length;
      }
    };
  };
  const lead = track(MELODY, 'square', 0.55, 0.92);
  const bass = track(BASS, 'triangle', 0.9, 0.9);
  const tick = () => {
    const horizon = c.currentTime + 1.2;
    lead(horizon);
    bass(horizon);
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
  if (enabled) startMusic();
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
