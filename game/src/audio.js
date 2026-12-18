// Ember Sigils — audio.js
// Synthesized WebAudio blips. No audio files, nothing loaded.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type, gainPeak) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, ac.currentTime + start);
  gain.gain.setValueAtTime(0.0001, ac.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(gainPeak || 0.12, ac.currentTime + start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + dur + 0.02);
}

export function sfxSelect() { tone(660, 0, 0.08, 'triangle', 0.06); }
export function sfxPlay() { tone(392, 0, 0.12, 'triangle', 0.1); tone(587, 0.05, 0.14, 'triangle', 0.1); }
export function sfxClash() { tone(196, 0, 0.2, 'sawtooth', 0.07); tone(147, 0.04, 0.24, 'square', 0.05); }
export function sfxHurt() { tone(220, 0, 0.18, 'sawtooth', 0.09); tone(165, 0.08, 0.22, 'sawtooth', 0.08); }
export function sfxCombo() { tone(523, 0, 0.1, 'triangle', 0.09); tone(659, 0.07, 0.1, 'triangle', 0.09); tone(784, 0.14, 0.16, 'triangle', 0.1); }
export function sfxWin() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.32, 'triangle', 0.12)); }
export function sfxLose() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.34, 'triangle', 0.11)); }
export function sfxTurn() { tone(440, 0, 0.09, 'sine', 0.07); }
