/*
 * So en 8 bits amb Web Audio (sense fitxers): la tonada de «Caga, tió» en bucle, fluixeta,
 * i efectes (cop de pal, caca que cau, regal que s'obre).
 * Els navegadors no deixen sonar res fins al primer toc: arrenca amb el primer gest de l'usuari.
 *
 * MELODY: [nota MIDI, durada en temps]. 0 = silenci. Retoca-la aquí si cal afinar la tonada.
 */
type Note = readonly [number, number];

/*
 * «El tió de Nadal», transcrita de la versió de referència (Sol major, ~100 bpm).
 * La tonada gira sobre Sol–La amb l'anacrusi «Re Re» i el motiu «Sol Fa# Sol La · Sol».
 * Una octava amunt perquè soni a consola de 8 bits. Corxera = 0,5 temps.
 */
const G = 79, A = 81, Fs = 78, D = 74, B = 83;
const MELODY: Note[] = [
  // Tió, tió… (Sol Sol Sol La · Sol) ×2
  [G, 0.5], [G, 0.5], [G, 0.5], [A, 0.5], [G, 1.5], [0, 0.5],
  [G, 0.5], [G, 0.5], [G, 0.5], [A, 0.5], [G, 1.5], [0, 0.5],
  // Re Re · Sol Fa# Sol La · Sol ×2
  [D, 0.5], [D, 0.5], [G, 0.5], [Fs, 0.5], [G, 0.5], [A, 0.5], [G, 1],
  [D, 0.5], [D, 0.5], [G, 0.5], [Fs, 0.5], [G, 0.5], [A, 0.5], [G, 1],
  // Fa# Sol La · Sol / Sol Fa# Sol La · Sol
  [0, 0.5], [Fs, 0.5], [G, 0.5], [A, 0.5], [G, 1], [0, 1],
  [G, 0.5], [Fs, 0.5], [G, 0.5], [A, 0.5], [G, 1.5], [0, 0.5],
  // Pica, pica! (Sol La Sol La…) i tancament Re Re · Sol
  [G, 0.5], [A, 0.5], [G, 0.5], [A, 0.5], [G, 0.5], [B, 0.5], [A, 1],
  [D, 0.5], [D, 0.5], [G, 1], [0, 2],
];
// Baix «oom-pah» (fonamental / quinta) seguint els acords: G G G G D G D G (un per compàs de 4 temps).
const bar = (root: number, fifth: number): Note[] => [[root, 1], [fifth, 1], [root, 1], [fifth, 1]];
const GB = bar(43, 50);
const DB = bar(38, 45);
const BASS: Note[] = [...GB, ...GB, ...GB, ...GB, ...DB, ...GB, ...DB, ...GB];
// Percussió: «txic» de soroll a cada contratemps.
const HATS: Note[] = Array.from({ length: 64 }, (_, i) => [i % 2 ? 1 : 0, 0.5] as Note);

const BPM = 100;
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
  musicGain.gain.value = 0.045; // fluixet
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 3200;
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
  const lead = track(MELODY, 'square', 0.5, 0.8);
  const bass = track(BASS, 'triangle', 1, 0.7);
  // Soroll blanc curt per a la percussió.
  const noise = c.createBuffer(1, c.sampleRate * 0.05, c.sampleRate);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  let hi = 0;
  let hat = t0;
  const hats = (horizon: number) => {
    while (hat < horizon) {
      const [on, d] = HATS[hi];
      if (on && hat >= c.currentTime) {
        const src = c.createBufferSource();
        const g = c.createGain();
        const hp = c.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 6000;
        src.buffer = noise;
        g.gain.setValueAtTime(0.25, hat);
        g.gain.exponentialRampToValueAtTime(0.001, hat + 0.04);
        src.connect(hp).connect(g).connect(musicGain!);
        src.start(hat);
      }
      hat += d * BEAT;
      hi = (hi + 1) % HATS.length;
    }
  };
  const tick = () => {
    const horizon = c.currentTime + 1.2;
    lead(horizon);
    bass(horizon);
    hats(horizon);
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
