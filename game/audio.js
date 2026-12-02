// audio.js — tiny synthesized bleeps, no audio files, created only after a gesture.

export const sfx = {
  ctx: null,
  muted: false,

  /** Create the audio context on the first user gesture; silent when unavailable. */
  ensure() {
    if (this.ctx !== null || this.muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  },

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  },

  /** One oscillator blip: frequency slide from `from` to `to` over `ms`. */
  blip(from, to, ms, type, gain) {
    if (this.ctx === null || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + ms / 1000);
      amp.gain.setValueAtTime(gain, t0);
      amp.gain.exponentialRampToValueAtTime(0.001, t0 + ms / 1000);
      osc.connect(amp);
      amp.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + ms / 1000 + 0.02);
    } catch {
      /* sound is decoration; never break the game */
    }
  },

  caught(multiplier) {
    this.blip(520 + multiplier * 90, 940 + multiplier * 90, 90, 'triangle', 0.08);
  },

  gold() {
    this.blip(880, 1560, 160, 'sine', 0.1);
  },

  heart() {
    this.blip(660, 990, 140, 'sine', 0.09);
  },

  hit() {
    this.blip(220, 55, 260, 'sawtooth', 0.14);
  },

  wave() {
    this.blip(392, 784, 220, 'square', 0.05);
  },

  over() {
    this.blip(320, 70, 520, 'triangle', 0.12);
  },

  start() {
    this.blip(440, 880, 140, 'triangle', 0.08);
  },
};
