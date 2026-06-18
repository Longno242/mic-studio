import { EffectSettings, AutoTuneSettings, DEFAULT_EFFECTS } from '../types';

export type AudioEngineState = 'idle' | 'starting' | 'running' | 'error';

export interface LevelData {
  input: number;
  output: number;
}

type StateListener = (state: AudioEngineState) => void;
type LevelListener = (levels: LevelData) => void;
type PitchListener = (pitch: number, note: string) => void;
type SpectrumListener = (input: Uint8Array, output: Uint8Array) => void;

type SinkableAudioContext = AudioContext & {
  setSinkId: (sinkId: string) => Promise<void>;
};

function makeSaturationCurve(amount: number): Float32Array {
  const n = 1024;
  const curve = new Float32Array(n);
  const k = Math.max(1, amount * 80);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

export class AudioEngine {
  private static instance: AudioEngine;

  private context: AudioContext | null = null;
  private micStream: MediaStream | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;

  private inputGainNode: GainNode | null = null;
  private highPassNode: BiquadFilterNode | null = null;
  private presenceNode: BiquadFilterNode | null = null;
  private lowEqNode: BiquadFilterNode | null = null;
  private midEqNode: BiquadFilterNode | null = null;
  private highEqNode: BiquadFilterNode | null = null;
  private deEsserNode: BiquadFilterNode | null = null;
  private warmthNode: WaveShaperNode | null = null;
  private compressorNode: DynamicsCompressorNode | null = null;
  private limiterNode: DynamicsCompressorNode | null = null;
  private noiseGateGain: GainNode | null = null;
  private outputGainNode: GainNode | null = null;
  private autoTuneNode: AudioWorkletNode | null = null;
  private noiseSuppressorNode: AudioWorkletNode | null = null;
  private analyserInput: AnalyserNode | null = null;
  private analyserOutput: AnalyserNode | null = null;
  private monitorGain: GainNode | null = null;
  private virtualMicGain: GainNode | null = null;
  private virtualMicDestination: MediaStreamAudioDestinationNode | null = null;
  private virtualMicElement: HTMLAudioElement | null = null;

  private state: AudioEngineState = 'idle';
  private monitorEnabled = false;
  private monitorVolume = 0.85;
  private virtualMicEnabled = false;
  private virtualMicDeviceId = '';
  private virtualMicVolume = 0.85;
  private noiseGateInterval: ReturnType<typeof setInterval> | null = null;
  private levelInterval: ReturnType<typeof setInterval> | null = null;

  private inputSpectrum = new Uint8Array(128);
  private outputSpectrum = new Uint8Array(128);

  private stateListeners = new Set<StateListener>();
  private levelListeners = new Set<LevelListener>();
  private pitchListeners = new Set<PitchListener>();
  private spectrumListeners = new Set<SpectrumListener>();

  private outputDeviceId = '';
  private effects: EffectSettings = { ...DEFAULT_EFFECTS };
  private autoTune: AutoTuneSettings | null = null;

  static getInstance(): AudioEngine {
    if (!AudioEngine.instance) AudioEngine.instance = new AudioEngine();
    return AudioEngine.instance;
  }

  onStateChange(listener: StateListener) {
    this.stateListeners.add(listener);
    return () => this.stateListeners.delete(listener);
  }

  onLevels(listener: LevelListener) {
    this.levelListeners.add(listener);
    return () => this.levelListeners.delete(listener);
  }

  onPitch(listener: PitchListener) {
    this.pitchListeners.add(listener);
    return () => this.pitchListeners.delete(listener);
  }

  onSpectrum(listener: SpectrumListener) {
    this.spectrumListeners.add(listener);
    return () => this.spectrumListeners.delete(listener);
  }

  getState() { return this.state; }

  private setState(state: AudioEngineState) {
    this.state = state;
    this.stateListeners.forEach((l) => l(state));
  }

  private async resumeContext() {
    if (this.context?.state === 'suspended') await this.context.resume();
  }

  private async setOutputDevice(deviceId: string) {
    if (!this.context || !deviceId || !('setSinkId' in this.context)) return;
    try {
      await (this.context as SinkableAudioContext).setSinkId(deviceId);
    } catch (err) {
      console.warn('Could not route audio to selected output:', err);
    }
  }

  async enumerateDevices(): Promise<MediaDeviceInfo[]> {
    try {
      const temp = await navigator.mediaDevices.getUserMedia({ audio: true });
      temp.getTracks().forEach((t) => t.stop());
    } catch { /* ok */ }
    return navigator.mediaDevices.enumerateDevices();
  }

  async start(micDeviceId: string, outputDeviceId: string) {
    this.setState('starting');
    this.outputDeviceId = outputDeviceId;

    try {
      await this.stop();

      this.context = new AudioContext({ latencyHint: 'interactive', sampleRate: 48000 });
      await this.setOutputDevice(outputDeviceId);
      await this.context.audioWorklet.addModule('/auto-tune-processor.js');
      await this.context.audioWorklet.addModule('/noise-suppressor-processor.js');

      const audioConstraints: MediaTrackConstraints = {
        echoCancellation: false,
        noiseSuppression: this.effects.noiseSuppression,
        autoGainControl: false,
        channelCount: 1,
        sampleRate: 48000,
      };
      if (micDeviceId) audioConstraints.deviceId = { ideal: micDeviceId };

      this.micStream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints });
      this.buildGraph();
      await this.resumeContext();
      this.startLevelMetering();
      this.setState('running');
    } catch (err) {
      console.error('AudioEngine start failed:', err);
      this.setState('error');
      throw err;
    }
  }

  private buildGraph() {
    if (!this.context || !this.micStream) return;
    const ctx = this.context;

    this.sourceNode = ctx.createMediaStreamSource(this.micStream);
    this.inputGainNode = ctx.createGain();

    this.highPassNode = ctx.createBiquadFilter();
    this.highPassNode.type = 'highpass';

    this.presenceNode = ctx.createBiquadFilter();
    this.presenceNode.type = 'peaking';
    this.presenceNode.frequency.value = 3200;
    this.presenceNode.Q.value = 0.8;

    this.lowEqNode = ctx.createBiquadFilter();
    this.lowEqNode.type = 'lowshelf';
    this.lowEqNode.frequency.value = 200;

    this.midEqNode = ctx.createBiquadFilter();
    this.midEqNode.type = 'peaking';
    this.midEqNode.frequency.value = 1000;
    this.midEqNode.Q.value = 1;

    this.highEqNode = ctx.createBiquadFilter();
    this.highEqNode.type = 'highshelf';
    this.highEqNode.frequency.value = 5000;

    this.deEsserNode = ctx.createBiquadFilter();
    this.deEsserNode.type = 'peaking';
    this.deEsserNode.frequency.value = 6500;
    this.deEsserNode.Q.value = 3;

    this.warmthNode = ctx.createWaveShaper();
    this.warmthNode.curve = makeSaturationCurve(0.25) as Float32Array<ArrayBuffer>;
    this.warmthNode.oversample = '4x';

    this.compressorNode = ctx.createDynamicsCompressor();
    this.compressorNode.attack.value = 0.003;
    this.compressorNode.release.value = 0.2;

    this.limiterNode = ctx.createDynamicsCompressor();
    this.limiterNode.threshold.value = -6;
    this.limiterNode.ratio.value = 20;
    this.limiterNode.attack.value = 0.001;
    this.limiterNode.release.value = 0.08;

    this.noiseGateGain = ctx.createGain();
    this.outputGainNode = ctx.createGain();

    this.autoTuneNode = new AudioWorkletNode(ctx, 'auto-tune-processor', { channelCount: 1 });
    this.autoTuneNode.port.onmessage = (e) => {
      if (e.data.type === 'pitch') this.pitchListeners.forEach((l) => l(e.data.pitch, e.data.note));
    };

    this.noiseSuppressorNode = new AudioWorkletNode(ctx, 'noise-suppressor-processor', { channelCount: 1 });

    this.analyserInput = ctx.createAnalyser();
    this.analyserInput.fftSize = 512;
    this.analyserInput.smoothingTimeConstant = 0.75;

    this.analyserOutput = ctx.createAnalyser();
    this.analyserOutput.fftSize = 512;
    this.analyserOutput.smoothingTimeConstant = 0.8;

    this.monitorGain = ctx.createGain();
    this.monitorGain.gain.value = 0;

    this.virtualMicGain = ctx.createGain();
    this.virtualMicGain.gain.value = 0;
    this.virtualMicDestination = ctx.createMediaStreamDestination();

    this.inputSpectrum = new Uint8Array(this.analyserInput.frequencyBinCount);
    this.outputSpectrum = new Uint8Array(this.analyserOutput.frequencyBinCount);

    // Signal chain
    this.sourceNode.connect(this.inputGainNode);
    this.inputGainNode.connect(this.analyserInput);
    this.inputGainNode.connect(this.noiseSuppressorNode);
    this.noiseSuppressorNode.connect(this.highPassNode);
    this.highPassNode.connect(this.presenceNode);
    this.presenceNode.connect(this.lowEqNode);
    this.lowEqNode.connect(this.midEqNode);
    this.midEqNode.connect(this.highEqNode);
    this.highEqNode.connect(this.deEsserNode);
    this.deEsserNode.connect(this.warmthNode);
    this.warmthNode.connect(this.compressorNode);
    this.compressorNode.connect(this.autoTuneNode);
    this.autoTuneNode.connect(this.noiseGateGain);
    this.noiseGateGain.connect(this.outputGainNode);
    this.outputGainNode.connect(this.limiterNode);
    this.limiterNode.connect(this.analyserOutput);
    this.limiterNode.connect(this.monitorGain);
    this.limiterNode.connect(this.virtualMicGain);
    this.monitorGain.connect(ctx.destination);
    this.virtualMicGain.connect(this.virtualMicDestination);

    this.virtualMicElement = new Audio();
    this.virtualMicElement.srcObject = this.virtualMicDestination.stream;
    this.virtualMicElement.autoplay = true;

    this.startNoiseGate();
    this.applyEffects(this.effects);
    if (this.autoTune) this.applyAutoTune(this.autoTune);
    if (this.monitorEnabled) this.monitorGain.gain.value = this.monitorVolume;
    if (this.virtualMicEnabled && this.virtualMicDeviceId) {
      void this.applyVirtualMicRouting();
    }
  }

  private async applyVirtualMicRouting() {
    if (!this.virtualMicElement || !this.virtualMicGain || !this.context) return;
    await this.resumeContext();
    if (this.virtualMicDeviceId && 'setSinkId' in this.virtualMicElement) {
      try {
        await (this.virtualMicElement as HTMLAudioElement & { setSinkId: (id: string) => Promise<void> })
          .setSinkId(this.virtualMicDeviceId);
      } catch (err) {
        console.warn('Virtual mic routing failed:', err);
      }
    }
    const vol = this.virtualMicEnabled ? this.virtualMicVolume : 0;
    this.virtualMicGain.gain.setTargetAtTime(vol, this.context.currentTime, 0.02);
    if (this.virtualMicEnabled) {
      await this.virtualMicElement.play().catch(() => {});
    }
  }

  private startNoiseGate() {
    if (this.noiseGateInterval) clearInterval(this.noiseGateInterval);

    this.noiseGateInterval = setInterval(() => {
      if (!this.analyserInput || !this.noiseGateGain || !this.effects.noiseGate || !this.context) return;

      const data = new Float32Array(this.analyserInput.fftSize);
      this.analyserInput.getFloatTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
      const db = 20 * Math.log10(Math.sqrt(sum / data.length) + 1e-10);

      const threshold = this.effects.noiseGateThreshold;
      const target = db > threshold ? 1 : 0.15;
      this.noiseGateGain.gain.setTargetAtTime(
        target,
        this.context.currentTime,
        target > this.noiseGateGain.gain.value ? 0.008 : 0.06,
      );
    }, 16);
  }

  private startLevelMetering() {
    if (this.levelInterval) clearInterval(this.levelInterval);

    this.levelInterval = setInterval(() => {
      const input = this.getLevel(this.analyserInput);
      const output = this.getLevel(this.analyserOutput);
      this.levelListeners.forEach((l) => l({ input, output }));

      if (this.analyserInput && this.analyserOutput && this.spectrumListeners.size > 0) {
        this.analyserInput.getByteFrequencyData(this.inputSpectrum);
        this.analyserOutput.getByteFrequencyData(this.outputSpectrum);
        this.spectrumListeners.forEach((l) => l(this.inputSpectrum, this.outputSpectrum));
      }
    }, 32);
  }

  private getLevel(analyser: AnalyserNode | null): number {
    if (!analyser) return 0;
    const data = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
    const db = 20 * Math.log10(Math.sqrt(sum / data.length) + 1e-10);
    return Math.max(0, Math.min(100, ((db + 60) / 60) * 100));
  }

  applyEffects(effects: EffectSettings) {
    this.effects = effects;
    if (!this.context) return;

    if (this.inputGainNode) this.inputGainNode.gain.value = this.dbToGain(effects.inputGain);
    if (this.outputGainNode) this.outputGainNode.gain.value = this.dbToGain(effects.outputGain);
    if (this.highPassNode) this.highPassNode.frequency.value = effects.highPass ? effects.highPassFreq : 20;
    if (this.presenceNode) this.presenceNode.gain.value = effects.presence;
    if (this.lowEqNode) this.lowEqNode.gain.value = effects.eqLow;
    if (this.midEqNode) this.midEqNode.gain.value = effects.eqMid;
    if (this.highEqNode) this.highEqNode.gain.value = effects.eqHigh;
    if (this.compressorNode) {
      this.compressorNode.threshold.value = effects.compressor ? effects.compressorThreshold : 0;
      this.compressorNode.ratio.value = effects.compressor ? effects.compressorRatio : 1;
    }
    if (this.limiterNode) this.limiterNode.threshold.value = effects.limiter ? -6 : 0;
    if (this.deEsserNode) {
      this.deEsserNode.gain.value = effects.deEsser ? -(effects.deEsserAmount / 100) * 12 : 0;
    }
    if (this.warmthNode) {
      const amt = effects.warmth ? effects.warmthAmount / 100 : 0;
      this.warmthNode.curve = makeSaturationCurve(amt) as Float32Array<ArrayBuffer>;
    }
    if (this.noiseSuppressorNode) {
      this.noiseSuppressorNode.port.postMessage({
        type: 'update',
        enabled: effects.noiseSuppression,
        strength: effects.noiseSuppressionStrength / 100,
      });
    }
  }

  applyAutoTune(settings: AutoTuneSettings) {
    this.autoTune = settings;
    if (!this.autoTuneNode) return;
    this.autoTuneNode.port.postMessage({
      type: 'update',
      enabled: settings.enabled,
      strength: settings.strength / 100,
      speed: settings.speed / 100,
      key: settings.key,
      scale: settings.scale,
      manualNote: settings.mode === 'manual' ? settings.retuneNote : 0,
      mode: settings.mode,
    });
  }

  async setMonitor(enabled: boolean) {
    this.monitorEnabled = enabled;
    if (!this.monitorGain || !this.context) return;
    await this.resumeContext();
    this.monitorGain.gain.setTargetAtTime(
      enabled ? this.monitorVolume : 0,
      this.context.currentTime,
      0.02,
    );
  }

  setMonitorVolume(volume: number) {
    this.monitorVolume = Math.max(0, Math.min(1, volume / 100));
    if (this.monitorEnabled && this.monitorGain && this.context) {
      this.monitorGain.gain.setTargetAtTime(this.monitorVolume, this.context.currentTime, 0.02);
    }
  }

  async setVirtualMic(enabled: boolean, deviceId?: string) {
    this.virtualMicEnabled = enabled;
    if (deviceId !== undefined) this.virtualMicDeviceId = deviceId;
    await this.applyVirtualMicRouting();
  }

  setVirtualMicVolume(volume: number) {
    this.virtualMicVolume = Math.max(0, Math.min(1, volume / 100));
    if (this.virtualMicEnabled && this.virtualMicGain && this.context) {
      this.virtualMicGain.gain.setTargetAtTime(this.virtualMicVolume, this.context.currentTime, 0.02);
    }
  }

  isVirtualMicActive() {
    return this.virtualMicEnabled && !!this.virtualMicDeviceId;
  }

  private dbToGain(db: number) { return Math.pow(10, db / 20); }

  async stop() {
    if (this.noiseGateInterval) { clearInterval(this.noiseGateInterval); this.noiseGateInterval = null; }
    if (this.levelInterval) { clearInterval(this.levelInterval); this.levelInterval = null; }
    if (this.micStream) { this.micStream.getTracks().forEach((t) => t.stop()); this.micStream = null; }
    if (this.virtualMicElement) {
      this.virtualMicElement.pause();
      this.virtualMicElement.srcObject = null;
      this.virtualMicElement = null;
    }
    if (this.context) { await this.context.close(); this.context = null; }
    this.sourceNode = null;
    this.setState('idle');
  }

  async changeMic(deviceId: string) {
    if (this.state === 'running') {
      const monitor = this.monitorEnabled;
      const vmOn = this.virtualMicEnabled;
      const vmDev = this.virtualMicDeviceId;
      const vmVol = this.virtualMicVolume;
      await this.start(deviceId, this.outputDeviceId);
      if (this.autoTune) this.applyAutoTune(this.autoTune);
      await this.setMonitor(monitor);
      this.virtualMicVolume = vmVol;
      await this.setVirtualMic(vmOn, vmDev);
    }
  }

  async changeOutput(deviceId: string) {
    this.outputDeviceId = deviceId;
    await this.setOutputDevice(deviceId);
  }
}
