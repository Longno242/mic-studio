export interface AudioDevice {
  deviceId: string;
  label: string;
  kind: MediaDeviceKind;
}

export interface EffectSettings {
  noiseSuppression: boolean;
  noiseSuppressionStrength: number;
  noiseGate: boolean;
  noiseGateThreshold: number;
  compressor: boolean;
  compressorThreshold: number;
  compressorRatio: number;
  highPass: boolean;
  highPassFreq: number;
  deEsser: boolean;
  deEsserAmount: number;
  eqLow: number;
  eqMid: number;
  eqHigh: number;
  limiter: boolean;
  warmth: boolean;
  warmthAmount: number;
  presence: number;
  inputGain: number;
  outputGain: number;
}

export interface AutoTuneSettings {
  enabled: boolean;
  mode: 'auto' | 'manual';
  strength: number;
  speed: number;
  key: string;
  scale: 'chromatic' | 'major' | 'minor';
  retuneNote: number;
}

export interface AppSettings {
  micDeviceId: string;
  outputDeviceId: string;
  activePresetId: string;
  effects: EffectSettings;
  autoTune: AutoTuneSettings;
  monitorEnabled: boolean;
  monitorVolume: number;
  virtualMicEnabled: boolean;
  virtualMicDeviceId: string;
  virtualMicVolume: number;
}

export const DEFAULT_EFFECTS: EffectSettings = {
  noiseSuppression: true,
  noiseSuppressionStrength: 85,
  noiseGate: true,
  noiseGateThreshold: -60,
  compressor: true,
  compressorThreshold: -32,
  compressorRatio: 3,
  highPass: true,
  highPassFreq: 80,
  deEsser: true,
  deEsserAmount: 50,
  eqLow: 0,
  eqMid: 0,
  eqHigh: 0,
  limiter: true,
  warmth: true,
  warmthAmount: 12,
  presence: 0,
  inputGain: -2,
  outputGain: -3,
};

export const DEFAULT_AUTOTUNE: AutoTuneSettings = {
  enabled: false,
  mode: 'auto',
  strength: 70,
  speed: 50,
  key: 'C',
  scale: 'chromatic',
  retuneNote: 0,
};

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export const SCALE_INTERVALS: Record<string, number[]> = {
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
};

export const KEY_OFFSETS: Record<string, number> = {
  C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5,
  'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11,
};
