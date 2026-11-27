// All sound is synthesized with the Web Audio API: short oscillator blips
// and filtered noise, no audio files, nothing fetched. The music is a quiet
// plucked loop that steps through an autumnal chord walk while you run.

const NOTES = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.0 };

/** One bar of the running tune: bass note, then three plucks. */
const TUNE = [
  { bass: 'C4', plucks: ['E4', 'G4', 'C5'] },
  { bass: 'A4', plucks: ['C5', 'E5', 'A5'] },
  { bass: 'F4', plucks: ['A4', 'C5', 'F4'] },
  { bass: 'G4', plucks: ['B4', 'D5', 'G5'] },
];

export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    this.musicTimer = null;
    this.bar = 0;
    this.step = 0;
  }

  /** Create the audio context on the first user gesture. */
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      this.context = new Ctor();
    } catch {
      this.context = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, seconds, type, gainValue, when = 0, slideTo = null) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + when;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), start + seconds);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(this.context.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  noise(seconds, gainValue, lowpass, when = 0) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + when;
    const length = Math.max(1, Math.floor(this.context.sampleRate * seconds));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(gainValue, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.connect(filter).connect(gain).connect(this.context.destination);
    source.start(start);
  }

  jump() {
    this.tone(320, 0.16, 'sine', 0.16, 0, 640);
  }

  doubleJump() {
    this.tone(420, 0.18, 'sine', 0.16, 0, 840);
  }

  slide() {
    this.noise(0.14, 0.1, 900);
  }

  pickup(kind) {
    if (kind === 'feather') {
      this.tone(NOTES.C5, 0.1, 'triangle', 0.18);
      this.tone(NOTES.E5, 0.1, 'triangle', 0.18, 0.08);
      this.tone(NOTES.G5, 0.16, 'triangle', 0.2, 0.16);
    } else if (kind === 'pie') {
      this.tone(NOTES.E5, 0.1, 'triangle', 0.18);
      this.tone(NOTES.G5, 0.14, 'triangle', 0.18, 0.08);
    } else {
      this.tone(NOTES.G5, 0.09, 'triangle', 0.16);
      this.tone(NOTES.A5, 0.12, 'triangle', 0.16, 0.06);
    }
  }

  hit() {
    this.noise(0.22, 0.3, 500);
    this.tone(140, 0.25, 'sawtooth', 0.18, 0, 60);
  }

  knifeThrow() {
    this.noise(0.18, 0.08, 2400);
  }

  stumble() {
    this.tone(220, 0.12, 'square', 0.08, 0, 160);
  }

  caught() {
    const seq = [NOTES.A4, NOTES.F4, NOTES.D4, NOTES.C4];
    seq.forEach((note, i) => this.tone(note, 0.28, 'sawtooth', 0.14, i * 0.22));
    this.noise(0.5, 0.2, 400, 0.1);
  }

  escaped() {
    const seq = [NOTES.C4, NOTES.E4, NOTES.G4, NOTES.C5, NOTES.E5, NOTES.G5];
    seq.forEach((note, i) => this.tone(note, 0.22, 'triangle', 0.18, i * 0.11));
    this.tone(NOTES.C5, 0.5, 'triangle', 0.12, 0.7);
  }

  click() {
    this.tone(660, 0.06, 'sine', 0.1);
  }

  startMusic() {
    if (!this.context || this.musicTimer) return;
    this.musicTimer = setInterval(() => this.playStep(), 190);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playStep() {
    if (this.muted || !this.context) return;
    const bar = TUNE[this.bar % TUNE.length];
    if (this.step === 0) this.tone(NOTES[bar.bass], 0.5, 'sine', 0.05);
    if (this.step < 3) this.tone(NOTES[bar.plucks[this.step]], 0.16, 'triangle', 0.045);
    this.step += 1;
    if (this.step >= 4) {
      this.step = 0;
      this.bar += 1;
    }
  }
}
