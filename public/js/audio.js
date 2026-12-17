// Petits sons générés par code (aucun fichier audio)
import { store } from './net.js';
let ac = null, muted = store.get('muted') === '1';
const last = {};
export const isMuted = () => muted;
export function toggleMute() { muted = !muted; store.set('muted', muted ? '1' : '0'); return muted; }
addEventListener('pointerdown', () => { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); }, true);

function tone(f, dur, { type = 'sine', to = f, vol = 0.12, at = 0 } = {}) {
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
}
const SOUNDS = {
  click: () => tone(520, 0.05, { type: 'triangle', vol: 0.06 }),
  buy: () => { tone(880, 0.07, { type: 'triangle' }); tone(1320, 0.12, { type: 'triangle', at: 0.06 }); },
  sell: () => { tone(900, 0.07, { type: 'triangle' }); tone(600, 0.12, { type: 'triangle', at: 0.06 }); },
  roll: () => { for (let i = 0; i < 4; i++) tone(300 + i * 90, 0.04, { type: 'square', vol: 0.025, at: i * 0.035 }); },
  star: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, { type: 'triangle', at: i * 0.07 })),
  drop: () => tone(190, 0.09, { to: 110, vol: 0.16 }),
  hit: () => tone(170 + Math.random() * 60, 0.06, { type: 'triangle', to: 80, vol: 0.05 }),
  cast: () => tone(360, 0.28, { type: 'sawtooth', to: 900, vol: 0.025 }),
  boom: () => tone(120, 0.3, { type: 'square', to: 35, vol: 0.05 }),
  fight: () => { tone(196, 0.25, { type: 'sawtooth', vol: 0.05 }); tone(294, 0.4, { type: 'sawtooth', vol: 0.05, at: 0.14 }); },
  win: () => [523, 659, 784].forEach((f, i) => tone(f, 0.3, { type: 'triangle', at: i * 0.1 })),
  lose: () => [330, 262, 196].forEach((f, i) => tone(f, 0.3, { type: 'triangle', at: i * 0.13 })),
  tick: () => tone(1000, 0.03, { type: 'square', vol: 0.03 }),
  error: () => tone(160, 0.14, { type: 'square', vol: 0.04 }),
};
const GAP = { hit: 0.07, cast: 0.12, boom: 0.15 };
export function play(k) {
  if (muted || !ac || ac.state !== 'running' || document.hidden) return;
  if (ac.currentTime - (last[k] ?? -1) < (GAP[k] || 0)) return;
  last[k] = ac.currentTime; SOUNDS[k]();
}
