import { AudioTrackId } from '../types/hud';

/**
 * Modular Web Audio synthesizer for local ambient soundscapes and real FFT analysis.
 * No external audio files required; designed to coexist with or swap for real streams later.
 */
class KairosAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeTrack: AudioTrackId = 'rain';
  private volume = 0.55;
  private playing = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.82;

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private stopActiveSources(): void {
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Node may already be stopped
      }
    }
    this.activeNodes = [];
  }

  private buildNoiseBuffer(ctx: AudioContext, type: 'pink' | 'brown'): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 4;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 2.8;
      }
    } else {
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  private startTrackNodes(ctx: AudioContext, track: AudioTrackId): void {
    if (!this.masterGain) return;
    this.stopActiveSources();

    if (track === 'rain') {
      const source = ctx.createBufferSource();
      source.buffer = this.buildNoiseBuffer(ctx, 'pink');
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1150;
      filter.Q.value = 0.65;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.12;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 340;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const trackGain = ctx.createGain();
      trackGain.gain.value = 0.9;

      source.connect(filter);
      filter.connect(trackGain);
      trackGain.connect(this.masterGain);

      source.start();
      lfo.start();
      this.activeNodes.push(source, filter, lfo, lfoGain, trackGain);
    } else if (track === 'brown') {
      const source = ctx.createBufferSource();
      source.buffer = this.buildNoiseBuffer(ctx, 'brown');
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 460;

      const trackGain = ctx.createGain();
      trackGain.gain.value = 0.72;

      source.connect(filter);
      filter.connect(trackGain);
      trackGain.connect(this.masterGain);

      source.start();
      this.activeNodes.push(source, filter, trackGain);
    } else {
      const oscA = ctx.createOscillator();
      oscA.type = 'sine';
      oscA.frequency.value = 110;

      const oscB = ctx.createOscillator();
      oscB.type = 'triangle';
      oscB.frequency.value = 165;

      const oscC = ctx.createOscillator();
      oscC.type = 'sine';
      oscC.frequency.value = 220.4;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 520;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.08;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 140;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const gainA = ctx.createGain();
      gainA.gain.value = 0.16;
      const gainB = ctx.createGain();
      gainB.gain.value = 0.07;
      const gainC = ctx.createGain();
      gainC.gain.value = 0.045;

      oscA.connect(gainA);
      oscB.connect(gainB);
      oscC.connect(gainC);
      gainA.connect(filter);
      gainB.connect(filter);
      gainC.connect(filter);
      filter.connect(this.masterGain);

      oscA.start();
      oscB.start();
      oscC.start();
      lfo.start();
      this.activeNodes.push(oscA, oscB, oscC, gainA, gainB, gainC, filter, lfo, lfoGain);
    }
  }

  public async play(track: AudioTrackId, volume: number): Promise<void> {
    this.activeTrack = track;
    this.volume = volume;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) {
      this.playing = true;
      return;
    }

    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    this.startTrackNodes(ctx, track);
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(Math.max(0.001, volume * 0.65), now, 0.08);
    this.playing = true;
  }

  public pause(): void {
    this.playing = false;
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0, now, 0.06);
    window.setTimeout(() => {
      if (!this.playing) this.stopActiveSources();
    }, 240);
  }

  public setVolume(volume: number): void {
    this.volume = volume;
    if (!this.ctx || !this.masterGain || !this.playing) return;
    this.masterGain.gain.setTargetAtTime(Math.max(0.001, volume * 0.65), this.ctx.currentTime, 0.05);
  }

  public async switchTrack(track: AudioTrackId): Promise<void> {
    this.activeTrack = track;
    if (this.playing) {
      await this.play(track, this.volume);
    }
  }

  public getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser || !this.playing) return false;
    this.analyser.getByteFrequencyData(target);
    return true;
  }

  public getTimeDomainData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser || !this.playing) return false;
    this.analyser.getByteTimeDomainData(target);
    return true;
  }

  public getActiveTrack(): AudioTrackId {
    return this.activeTrack;
  }

  public playChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.0001, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.09 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 0.85);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.9);
    });
  }
}

export const audioEngine = new KairosAudioEngine();
