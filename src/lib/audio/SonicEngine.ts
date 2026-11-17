/**
 * SonicEngine — a tiny generative groovebox on the Web Audio API.
 *
 * It exists so the "Sonic Frequency" section can drive a *real-time* FFT
 * equalizer without shipping (or infringing on) any recordings: every sound
 * is synthesized from oscillators and noise, sequenced by a look-ahead
 * scheduler. Four original mood sketches loosely echo the genres in the
 * rotation — they are not transcriptions of any existing track.
 *
 *   voices → master gain → limiter → analyser → speakers
 */

export type SonicEngineId = "soul" | "urban" | "corrido" | "energy";

interface Sketch {
  /** Sequencer steps per bar (16 = 4/4 in sixteenths, 12 = 3/4 in sixteenths). */
  stepsPerBar: number;
  /** Steps per quarter note. */
  stepsPerBeat: number;
  bars: number;
  step: (engine: SonicEngine, bar: number, step: number, time: number, beat: number) => void;
}

const midiToHz = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_S = 0.12;

/* ── Sketches ────────────────────────────────────────────────────────────── */

const SOUL: Sketch = {
  stepsPerBar: 16,
  stepsPerBeat: 4,
  bars: 4,
  step(e, bar, step, t, beat) {
    const chords = [
      { keys: [50, 53, 57, 60, 64], bass: 38 }, // Dm9
      { keys: [53, 57, 59, 64], bass: 43 }, // G13
      { keys: [52, 55, 59, 62], bass: 36 }, // Cmaj9
      { keys: [55, 61, 65], bass: 33 }, // A7♯5
    ];
    const chord = chords[bar];
    if (step === 0) {
      e.keys(t, chord.keys, beat * 3.4, 0.2);
      e.bass(t, chord.bass, beat * 2.2, 0.5, "sine");
    }
    if (step === 10) {
      e.keys(t, chord.keys.slice(1), beat * 1.2, 0.11);
      e.bass(t, chord.bass, beat * 0.9, 0.36, "sine");
    }
    if (step === 14) e.bass(t, chord.bass + 7, beat * 0.4, 0.26, "sine");
    if (step === 0 || step === 10 || (step === 7 && bar % 2 === 1)) e.kick(t, step === 7 ? 0.45 : 0.85);
    if (step === 4 || step === 12) e.rim(t, 0.42);
    if (step % 2 === 0) e.hat(t, step % 4 === 2 ? 0.14 : 0.07, false);
  },
};

const URBAN: Sketch = {
  stepsPerBar: 16,
  stepsPerBeat: 4,
  bars: 4,
  step(e, bar, step, t, beat) {
    const chords = [
      { pad: [54, 57, 61, 64], bass: 30 }, // F♯m7
      { pad: [50, 54, 57, 61], bass: 38 }, // Dmaj7
      { pad: [52, 57, 61, 64], bass: 33 }, // A/E
      { pad: [52, 56, 59, 62], bass: 28 }, // E7
    ];
    const chord = chords[bar];
    if (step === 0) {
      e.pad(t, chord.pad, beat * 4, 0.085);
      e.bass(t, chord.bass + 12, beat * 1.4, 0.62, "sine", chord.bass + 15);
    }
    if (step === 7) e.bass(t, chord.bass + 12, beat * 0.5, 0.5, "sine");
    if (step === 10) e.bass(t, chord.bass + 19, beat * 0.9, 0.46, "sine", chord.bass + 12);
    if (step === 0 || step === 7 || step === 10) e.kick(t, 0.9);
    if (step === 4 || step === 12) e.snare(t, 0.5);
    // swung hats with a 32nd-note roll at the end of every other bar
    if (step % 2 === 0) e.hat(t, 0.13, false);
    else if (step % 4 === 3) e.hat(t + beat * 0.06, 0.07, false);
    if (bar % 2 === 1 && step >= 14) e.hat(t + beat * 0.125, 0.09, false);
    const bells: Record<number, number[]> = { 0: [2, 73, 11, 76], 1: [5, 78, 13, 73], 2: [2, 76, 9, 73], 3: [3, 71, 11, 68] };
    const line = bells[bar];
    for (let i = 0; i < line.length; i += 2) if (line[i] === step) e.pluck(t, line[i + 1], beat * 0.9, 0.1);
  },
};

const CORRIDO: Sketch = {
  stepsPerBar: 12,
  stepsPerBeat: 4,
  bars: 8,
  step(e, bar, step, t, beat) {
    const em = { strum: [52, 59, 64, 67], root: 40, fifth: 47 };
    const b7 = { strum: [54, 57, 59, 63], root: 35, fifth: 42 };
    const am = { strum: [52, 57, 60, 64], root: 45, fifth: 40 };
    const progression = [em, em, b7, em, am, em, b7, em];
    const chord = progression[bar];
    // oom–pah–pah
    if (step === 0) e.bass(t, chord.root, beat * 0.9, 0.6, "sawtooth");
    if (step === 8 && bar % 2 === 1) e.bass(t, chord.fifth, beat * 0.7, 0.45, "sawtooth");
    if (step === 4 || step === 8) chord.strum.forEach((note, i) => e.pluck(t + i * 0.012, note, beat * 0.45, 0.07));
    // requinto-style runs (original lines in E harmonic minor)
    const runs: number[][] = [
      [0, 71, 2, 72, 4, 71, 6, 69, 8, 67, 10, 69],
      [0, 71, 4, 76, 8, 75, 10, 71],
      [0, 75, 2, 76, 4, 75, 6, 71, 8, 69, 10, 66],
      [0, 67, 4, 64, 8, 64],
      [0, 72, 2, 76, 4, 81, 6, 79, 8, 76, 10, 72],
      [0, 71, 2, 67, 4, 71, 8, 76],
      [0, 78, 2, 75, 4, 71, 6, 69, 8, 66, 10, 63],
      [0, 64, 6, 71, 8, 76],
    ];
    const run = runs[bar];
    for (let i = 0; i < run.length; i += 2) if (run[i] === step) e.pluck(t, run[i + 1], beat * 0.5, 0.17, true);
  },
};

const ENERGY: Sketch = {
  stepsPerBar: 16,
  stepsPerBeat: 4,
  bars: 4,
  step(e, bar, step, t, beat) {
    const chords = [
      { stab: [57, 60, 64], bass: 33 }, // Am
      { stab: [57, 60, 65], bass: 29 }, // F
      { stab: [55, 60, 64], bass: 36 }, // C
      { stab: [55, 59, 62], bass: 31 }, // G
    ];
    const chord = chords[bar];
    if (step % 4 === 0) e.kick(t, 1);
    if (step % 4 === 2) {
      e.hat(t, 0.16, true);
      e.bass(t, chord.bass + 12, beat * 0.42, 0.42, "sawtooth");
    }
    if (step === 4 || step === 12) e.snare(t, 0.34);
    if (step === 0 || step === 3 || step === 6 || step === 11) e.stab(t, chord.stab, beat * 0.5, 0.11);
    const arp = [...chord.stab, chord.stab[0] + 12];
    e.pluck(t, arp[step % arp.length] + 12, beat * 0.3, 0.035);
    if (bar === 3 && step >= 12) e.hat(t + beat * 0.125, 0.08, false);
  },
};

const SKETCHES: Record<SonicEngineId, Sketch> = { soul: SOUL, urban: URBAN, corrido: CORRIDO, energy: ENERGY };

/* ── Engine ──────────────────────────────────────────────────────────────── */

export class SonicEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private noise: AudioBuffer | null = null;

  private timer: number | null = null;
  private sketch: Sketch = SOUL;
  private bpm = 76;
  private nextTime = 0;
  private position = 0;
  private volume = 0.75;
  private brassVoice: { osc: OscillatorNode; gain: GainNode; filter: BiquadFilterNode } | null = null;

  playing = false;

  /** Lazily creates the audio graph — must be called from a user gesture. */
  private ensure(): AudioContext {
    if (this.ctx && this.master) return this.ctx;
    const ctx = new AudioContext({ latencyHint: "interactive" });

    const master = ctx.createGain();
    master.gain.value = 0;

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.knee.value = 8;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.2;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.78;
    analyser.minDecibels = -88;
    analyser.maxDecibels = -18;

    master.connect(limiter);
    limiter.connect(analyser);
    analyser.connect(ctx.destination);

    // 1 s of white noise shared by all percussive voices
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const channel = noise.getChannelData(0);
    for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1;

    this.ctx = ctx;
    this.master = master;
    this.analyser = analyser;
    this.noise = noise;
    return ctx;
  }

  getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  get sampleRate(): number {
    return this.ctx?.sampleRate ?? 48000;
  }

  async start(id: SonicEngineId, bpm: number): Promise<void> {
    const ctx = this.ensure();
    if (ctx.state !== "running") await ctx.resume();
    this.setSketch(id, bpm);
    this.fade(this.volume, 0.25);
    if (this.playing) return;
    this.playing = true;
    this.position = 0;
    this.nextTime = ctx.currentTime + 0.06;
    this.timer = window.setInterval(() => this.schedule(), LOOKAHEAD_MS);
  }

  stop(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.playing) this.fade(0, 0.35);
    this.playing = false;
  }

  /** Switch mood; restarts the pattern on the next step so the change is tight. */
  setSketch(id: SonicEngineId, bpm: number): void {
    const next = SKETCHES[id];
    if (next !== this.sketch) this.position = 0;
    this.sketch = next;
    this.bpm = bpm;
  }

  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume));
    if (this.playing || this.brassVoice) this.fade(this.volume, 0.08);
  }

  dispose(): void {
    this.stop();
    this.brassNote(null);
    const ctx = this.ctx;
    this.ctx = null;
    this.master = null;
    this.analyser = null;
    if (ctx && ctx.state !== "closed") void ctx.close();
  }

  private fade(target: number, seconds: number): void {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const gain = this.master.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(target * 0.9, now + seconds);
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const { stepsPerBar, stepsPerBeat, bars } = this.sketch;
    const beat = 60 / this.bpm;
    const stepSeconds = beat / stepsPerBeat;
    // Dropped behind (background tab)? Jump forward instead of bursting.
    if (this.nextTime < ctx.currentTime - 0.2) this.nextTime = ctx.currentTime + 0.05;
    while (this.nextTime < ctx.currentTime + SCHEDULE_AHEAD_S) {
      const step = this.position % stepsPerBar;
      const bar = Math.floor(this.position / stepsPerBar) % bars;
      this.sketch.step(this, bar, step, this.nextTime, beat);
      this.nextTime += stepSeconds;
      this.position += 1;
    }
  }

  /* ── voices ───────────────────────────────────────────────────────────── */

  private out(level: number, time: number, attack: number, decay: number): GainNode | null {
    if (!this.ctx || !this.master) return null;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(level, 0.0002), time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + attack + decay);
    gain.connect(this.master);
    return gain;
  }

  private noiseSource(time: number, duration: number): AudioBufferSourceNode | null {
    if (!this.ctx || !this.noise) return null;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noise;
    source.start(time, Math.random() * 0.5, duration + 0.05);
    return source;
  }

  kick(time: number, level: number): void {
    const ctx = this.ctx;
    const gain = this.out(level, time, 0.002, 0.34);
    if (!ctx || !gain) return;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(155, time);
    osc.frequency.exponentialRampToValueAtTime(43, time + 0.11);
    osc.connect(gain);
    osc.start(time);
    osc.stop(time + 0.4);
  }

  snare(time: number, level: number): void {
    const ctx = this.ctx;
    const gain = this.out(level, time, 0.001, 0.17);
    const source = this.noiseSource(time, 0.2);
    if (!ctx || !gain || !source) return;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 1900;
    band.Q.value = 0.7;
    source.connect(band);
    band.connect(gain);
    const body = ctx.createOscillator();
    body.type = "triangle";
    body.frequency.setValueAtTime(210, time);
    body.frequency.exponentialRampToValueAtTime(130, time + 0.08);
    const bodyGain = this.out(level * 0.5, time, 0.001, 0.09);
    if (bodyGain) {
      body.connect(bodyGain);
      body.start(time);
      body.stop(time + 0.12);
    }
  }

  rim(time: number, level: number): void {
    const ctx = this.ctx;
    const gain = this.out(level, time, 0.001, 0.045);
    if (!ctx || !gain) return;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = 1720;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 1700;
    band.Q.value = 3;
    osc.connect(band);
    band.connect(gain);
    osc.start(time);
    osc.stop(time + 0.06);
  }

  hat(time: number, level: number, open: boolean): void {
    const ctx = this.ctx;
    const decay = open ? 0.2 : 0.035;
    const gain = this.out(level, time, 0.001, decay);
    const source = this.noiseSource(time, decay + 0.02);
    if (!ctx || !gain || !source) return;
    const high = ctx.createBiquadFilter();
    high.type = "highpass";
    high.frequency.value = 7600;
    source.connect(high);
    high.connect(gain);
  }

  bass(time: number, midi: number, duration: number, level: number, type: OscillatorType, glideFrom?: number): void {
    const ctx = this.ctx;
    const gain = this.out(level, time, 0.008, duration);
    if (!ctx || !gain) return;
    const osc = ctx.createOscillator();
    osc.type = type;
    if (glideFrom !== undefined) {
      osc.frequency.setValueAtTime(midiToHz(glideFrom), time);
      osc.frequency.exponentialRampToValueAtTime(midiToHz(midi), time + 0.09);
    } else {
      osc.frequency.setValueAtTime(midiToHz(midi), time);
    }
    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = type === "sine" ? 420 : 620;
    low.Q.value = 0.8;
    osc.connect(low);
    low.connect(gain);
    osc.start(time);
    osc.stop(time + duration + 0.1);
  }

  /** Electric-piano-ish chord: sine fundamentals + soft triangle shimmer. */
  keys(time: number, notes: number[], duration: number, level: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    notes.forEach((midi, index) => {
      const gain = this.out(level / Math.sqrt(notes.length), time + index * 0.006, 0.012, duration);
      if (!gain) return;
      const low = ctx.createBiquadFilter();
      low.type = "lowpass";
      low.frequency.value = 1900;
      low.connect(gain);
      (["sine", "triangle"] as const).forEach((type, voice) => {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = midiToHz(midi);
        osc.detune.value = voice === 0 ? -4 : 5;
        const mix = ctx.createGain();
        mix.gain.value = voice === 0 ? 1 : 0.32;
        osc.connect(mix);
        mix.connect(low);
        osc.start(time);
        osc.stop(time + duration + 0.2);
      });
    });
  }

  /** Slow, filtered saw pad. */
  pad(time: number, notes: number[], duration: number, level: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + duration * 0.3);
    gain.gain.linearRampToValueAtTime(0.0001, time + duration * 1.05);
    gain.connect(this.master);
    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.setValueAtTime(500, time);
    low.frequency.linearRampToValueAtTime(1300, time + duration * 0.5);
    low.connect(gain);
    notes.forEach((midi) => {
      [-7, 7].forEach((detune) => {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.value = midiToHz(midi);
        osc.detune.value = detune;
        osc.connect(low);
        osc.start(time);
        osc.stop(time + duration * 1.1);
      });
    });
  }

  /** Plucked string / bell. `bright` adds a nylon-like upper partial. */
  pluck(time: number, midi: number, duration: number, level: number, bright = false): void {
    const ctx = this.ctx;
    const gain = this.out(level, time, 0.003, duration);
    if (!ctx || !gain) return;
    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.setValueAtTime(bright ? 5200 : 3400, time);
    low.frequency.exponentialRampToValueAtTime(bright ? 1100 : 700, time + duration);
    low.connect(gain);
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = midiToHz(midi);
    osc.connect(low);
    osc.start(time);
    osc.stop(time + duration + 0.1);
    if (bright) {
      const upper = ctx.createOscillator();
      upper.type = "sawtooth";
      upper.frequency.value = midiToHz(midi);
      const mix = ctx.createGain();
      mix.gain.value = 0.22;
      upper.connect(mix);
      mix.connect(low);
      upper.start(time);
      upper.stop(time + duration + 0.1);
    }
  }

  /** Short detuned-saw chord stab. */
  stab(time: number, notes: number[], duration: number, level: number): void {
    const ctx = this.ctx;
    const gain = this.out(level, time, 0.004, duration);
    if (!ctx || !gain) return;
    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.setValueAtTime(3800, time);
    low.frequency.exponentialRampToValueAtTime(900, time + duration);
    low.Q.value = 1.2;
    low.connect(gain);
    notes.forEach((midi) => {
      [-9, 9].forEach((detune) => {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.value = midiToHz(midi);
        osc.detune.value = detune;
        osc.connect(low);
        osc.start(time);
        osc.stop(time + duration + 0.1);
      });
    });
  }

  /**
   * Monophonic brass voice for the trumpet valves: a sawtooth through a
   * low-pass whose cutoff "blooms" on the attack. Pass `null` to release.
   * Changing pitch while a note sounds slurs to it (legato).
   */
  async brassNote(midi: number | null): Promise<void> {
    if (midi === null) {
      const voice = this.brassVoice;
      if (!voice || !this.ctx) return;
      this.brassVoice = null;
      const now = this.ctx.currentTime;
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setValueAtTime(voice.gain.gain.value, now);
      voice.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      voice.osc.stop(now + 0.16);
      if (!this.playing) this.fade(0, 0.3);
      return;
    }

    const ctx = this.ensure();
    if (ctx.state !== "running") await ctx.resume();
    if (!this.master) return;
    const now = ctx.currentTime;
    if (!this.playing) this.fade(this.volume, 0.03);

    if (this.brassVoice) {
      this.brassVoice.osc.frequency.cancelScheduledValues(now);
      this.brassVoice.osc.frequency.setTargetAtTime(midiToHz(midi), now, 0.018);
      return;
    }

    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = midiToHz(midi);

    const vibrato = ctx.createOscillator();
    vibrato.frequency.value = 5.4;
    const depth = ctx.createGain();
    depth.gain.setValueAtTime(0, now);
    depth.gain.linearRampToValueAtTime(7, now + 0.5);
    vibrato.connect(depth);
    depth.connect(osc.detune);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(450, now);
    filter.frequency.exponentialRampToValueAtTime(3000, now + 0.07);
    filter.frequency.exponentialRampToValueAtTime(1700, now + 0.35);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.3, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.3);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    vibrato.start(now);
    osc.onended = () => vibrato.stop();
    this.brassVoice = { osc, gain, filter };
  }
}
