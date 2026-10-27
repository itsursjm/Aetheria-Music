import { EqualizerSettings } from '../types/music';

export const EQ_FREQUENCIES = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];

export class AudioEngine {
  private audioCtx: AudioContext | null = null;
  private audioElement: HTMLAudioElement;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private preAmpGain: GainNode | null = null;
  private bassBoostFilter: BiquadFilterNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];
  private analyser: AnalyserNode | null = null;
  private masterGain: GainNode | null = null;
  private isInitialized = false;

  constructor() {
    this.audioElement = new Audio();
    this.audioElement.crossOrigin = 'anonymous';
    this.audioElement.preload = 'auto';
  }

  public init() {
    if (this.isInitialized) return;

    try {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      this.audioCtx = new AudioCtxClass({
        latencyHint: 'playback',
      });

      this.sourceNode = this.audioCtx.createMediaElementSource(this.audioElement);

      // Pre-amp gain
      this.preAmpGain = this.audioCtx.createGain();
      this.preAmpGain.gain.value = 1.0;

      // Bass boost filter
      this.bassBoostFilter = this.audioCtx.createBiquadFilter();
      this.bassBoostFilter.type = 'peaking';
      this.bassBoostFilter.frequency.value = 60;
      this.bassBoostFilter.Q.value = 1.2;
      this.bassBoostFilter.gain.value = 0;

      // 10-band EQ filters
      this.eqFilters = EQ_FREQUENCIES.map((freq, index) => {
        const filter = this.audioCtx!.createBiquadFilter();
        if (index === 0) {
          filter.type = 'lowshelf';
        } else if (index === EQ_FREQUENCIES.length - 1) {
          filter.type = 'highshelf';
        } else {
          filter.type = 'peaking';
          filter.Q.value = 1.4;
        }
        filter.frequency.value = freq;
        filter.gain.value = 0;
        return filter;
      });

      // Spectrum Analyser
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.82;

      // Master gain
      this.masterGain = this.audioCtx.createGain();
      this.masterGain.gain.value = 0.8;

      // Connect node pipeline:
      // Source -> PreAmp -> BassBoost -> EQ Filters (0..9) -> Analyser -> MasterGain -> Destination
      let lastNode: AudioNode = this.sourceNode;

      lastNode.connect(this.preAmpGain);
      lastNode = this.preAmpGain;

      lastNode.connect(this.bassBoostFilter);
      lastNode = this.bassBoostFilter;

      for (const filter of this.eqFilters) {
        lastNode.connect(filter);
        lastNode = filter;
      }

      lastNode.connect(this.analyser);
      this.analyser.connect(this.masterGain);
      this.masterGain.connect(this.audioCtx.destination);

      this.isInitialized = true;
    } catch (err) {
      console.warn('[AudioEngine] Web Audio API init fallback:', err);
    }
  }

  public async resumeContext() {
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      await this.audioCtx.resume();
    }
  }

  public getAudioElement(): HTMLAudioElement {
    return this.audioElement;
  }

  public getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  public loadTrack(streamUrl: string) {
    this.init();
    this.audioElement.src = streamUrl;
    this.audioElement.load();
  }

  public async play() {
    this.init();
    await this.resumeContext();
    return this.audioElement.play();
  }

  public pause() {
    this.audioElement.pause();
  }

  public seek(seconds: number) {
    if (isFinite(seconds)) {
      this.audioElement.currentTime = seconds;
    }
  }

  public setVolume(vol: number) {
    const clamped = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.audioCtx) {
      this.masterGain.gain.setTargetAtTime(clamped, this.audioCtx.currentTime, 0.02);
    } else {
      this.audioElement.volume = clamped;
    }
  }

  public applyEqualizer(settings: EqualizerSettings) {
    if (!this.isInitialized || !this.audioCtx) return;

    // Apply pre-amp dB to linear gain
    if (this.preAmpGain) {
      const preAmpLinear = settings.isEnabled ? Math.pow(10, settings.preamp / 20) : 1.0;
      this.preAmpGain.gain.setTargetAtTime(preAmpLinear, this.audioCtx.currentTime, 0.05);
    }

    // Apply bass boost (0-100% -> 0 to 12dB boost)
    if (this.bassBoostFilter) {
      const boostGain = settings.isEnabled ? (settings.bassBoost / 100) * 12 : 0;
      this.bassBoostFilter.gain.setTargetAtTime(boostGain, this.audioCtx.currentTime, 0.05);
    }

    // Apply 10 bands
    this.eqFilters.forEach((filter, index) => {
      const gainVal = settings.isEnabled ? (settings.bands[index] || 0) : 0;
      filter.gain.setTargetAtTime(gainVal, this.audioCtx!.currentTime, 0.05);
    });
  }

  public getFrequencyData(outputArray: Uint8Array): void {
    if (this.analyser) {
      this.analyser.getByteFrequencyData(outputArray);
    }
  }
}

export const globalAudioEngine = new AudioEngine();
