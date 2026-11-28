// Synthesized sound for GOBBLE DASH: every effect and the music loop are
// built with WebAudio oscillators, so the game ships no audio files at all.
// Nothing here runs until the player first interacts (a browser rule), and
// every call is guarded, so a headless screenshot run stays silent and safe.

const NOTE = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99 };

/** A cheerful little harvest-time loop, in C major. */
const MELODY = [
  [NOTE.E4, 0.22], [NOTE.G4, 0.22], [NOTE.A4, 0.22], [NOTE.G4, 0.22],
  [NOTE.E4, 0.22], [NOTE.C4, 0.22], [NOTE.D4, 0.22], [NOTE.E4, 0.44],
  [NOTE.F4, 0.22], [NOTE.G4, 0.22], [NOTE.E4, 0.22], [NOTE.D4, 0.22],
  [NOTE.C4, 0.44], [0, 0.22], [NOTE.G4, 0.22], [NOTE.C5, 0.44],
];

export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  /** Create the audio context on the first user gesture. Safe to call often. */
  unlock() {
    try {
      if (!this.context) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        this.context = new AudioContext();
      }
      if (this.context.state === 'suspended') void this.context.resume();
    } catch {
      this.context = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopMusic();
    else if (this.context) this.startMusic();
    return this.muted;
  }

  /** One short tone: frequency, seconds, waveform, volume. */
  tone(frequency, duration, type = 'sine', volume = 0.12, when = 0) {
    if (!this.context || this.muted) return;
    try {
      const start = this.context.currentTime + when;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      oscillator.connect(gain).connect(this.context.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.02);
    } catch {
      /* sound is decoration; a failure never breaks the game */
    }
  }

  /** A quick pitch slide, for gobbles and whooshes. */
  slide(from, to, duration, type = 'sawtooth', volume = 0.1) {
    if (!this.context || this.muted) return;
    try {
      const start = this.context.currentTime;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(from, start);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + duration);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      oscillator.connect(gain).connect(this.context.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.02);
    } catch {
      /* sound is decoration */
    }
  }

  gobble() {
    // Gobble-gobble: three fast falling clucks.
    this.slide(420, 180, 0.09, 'square', 0.07);
    this.slide(420, 180, 0.09, 'square', 0.07);
    setTimeout(() => this.slide(380, 150, 0.12, 'square', 0.07), 90);
  }

  cluck() {
    this.slide(520, 260, 0.07, 'triangle', 0.1);
  }

  pickup() {
    this.tone(880, 0.09, 'sine', 0.1);
    this.tone(1318, 0.14, 'sine', 0.09, 0.07);
  }

  featherFanfare() {
    [523, 659, 784, 1047].forEach((frequency, index) => this.tone(frequency, 0.14, 'triangle', 0.1, index * 0.08));
  }

  thud() {
    this.slide(160, 55, 0.22, 'sine', 0.22);
    this.tone(90, 0.18, 'triangle', 0.14);
  }

  dash() {
    this.slide(300, 900, 0.18, 'sine', 0.08);
  }

  alarm() {
    this.tone(660, 0.12, 'square', 0.06);
    this.tone(520, 0.12, 'square', 0.06, 0.13);
  }

  stageClear() {
    [392, 523, 659].forEach((frequency, index) => this.tone(frequency, 0.16, 'triangle', 0.11, index * 0.1));
  }

  winJingle() {
    [523, 659, 784, 1047, 784, 1047].forEach((frequency, index) => this.tone(frequency, 0.22, 'triangle', 0.12, index * 0.13));
  }

  loseJingle() {
    [392, 370, 349, 311].forEach((frequency, index) => this.tone(frequency, 0.3, 'triangle', 0.11, index * 0.22));
  }

  startMusic() {
    if (!this.context || this.muted || this.musicTimer !== null) return;
    this.musicStep = 0;
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.context) return;
      const [frequency, duration] = MELODY[this.musicStep % MELODY.length];
      if (frequency > 0) this.tone(frequency, duration, 'triangle', 0.045);
      this.musicStep += 1;
    }, 220);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
