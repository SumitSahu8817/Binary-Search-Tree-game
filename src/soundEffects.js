// Web Audio API Sound Effects Synthesizer for retro game sound effects

class SoundEffects {
  constructor() {
    this.ctx = null;
  }

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playTone(freq, type, duration, delay = 0) {
    try {
      this.init();
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime + delay);
      
      gain.gain.setValueAtTime(0.08, this.ctx.currentTime + delay);
      // Linear ramp to 0 for fade out
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + delay + duration);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start(this.ctx.currentTime + delay);
      osc.stop(this.ctx.currentTime + delay + duration);
    } catch (e) {
      console.warn("AudioContext tone failure:", e);
    }
  }

  playClick() {
    this.playTone(600, 'sine', 0.08);
  }

  playSuccess() {
    // E.g. A nice short major arpeggio
    this.playTone(523.25, 'sine', 0.1, 0); // C5
    this.playTone(659.25, 'sine', 0.12, 0.06); // E5
    this.playTone(783.99, 'sine', 0.2, 0.12); // G5
  }

  playError() {
    // A low buzz
    this.playTone(130, 'sawtooth', 0.25);
  }

  playWin() {
    // A celebratory ascending sequence
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C4, E4, G4, C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      this.playTone(freq, 'sine', 0.25, idx * 0.09);
    });
  }

  playLose() {
    // Descending sad tones
    this.playTone(392.00, 'triangle', 0.2, 0);
    this.playTone(349.23, 'triangle', 0.2, 0.12);
    this.playTone(311.13, 'triangle', 0.35, 0.24);
  }
}

export const sounds = new SoundEffects();
