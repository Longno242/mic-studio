// Pitch detection and correction AudioWorklet processor
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

const SCALE_INTERVALS = {
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
};

const KEY_OFFSETS = {
  C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5,
  'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11,
};

class AutoTuneProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.enabled = false;
    this.strength = 0.7;
    this.speed = 0.5;
    this.key = 'C';
    this.scale = 'chromatic';
    this.manualNote = 0;
    this.mode = 'auto';

    this.bufferSize = 2048;
    this.buffer = new Float32Array(this.bufferSize);
    this.bufferIndex = 0;
    this.pitchShift = 1.0;
    this.targetShift = 1.0;
    this.delayBuffer = new Float32Array(4096);
    this.delayIndex = 0;
    this.readIndex = 0;
    this.detectedPitch = 0;
    this.detectedNote = '--';

    this.port.onmessage = (e) => {
      const { type, ...params } = e.data;
      if (type === 'update') {
        Object.assign(this, params);
      }
    };
  }

  freqToMidi(freq) {
    if (freq <= 0) return 0;
    return 12 * Math.log2(freq / 440) + 69;
  }

  midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  detectPitch(buffer) {
    const minPeriod = Math.floor(sampleRate / 1000);
    const maxPeriod = Math.floor(sampleRate / 60);
    let bestPeriod = 0;
    let bestCorr = 0;

    const size = Math.min(buffer.length, 2048);
    for (let period = minPeriod; period < maxPeriod; period++) {
      let corr = 0;
      let norm = 0;
      for (let i = 0; i < size - period; i++) {
        corr += buffer[i] * buffer[i + period];
        norm += buffer[i] * buffer[i] + buffer[i + period] * buffer[i + period];
      }
      corr = norm > 0 ? (2 * corr) / norm : 0;
      if (corr > bestCorr) {
        bestCorr = corr;
        bestPeriod = period;
      }
    }

    if (bestCorr < 0.85 || bestPeriod === 0) return 0;
    return sampleRate / bestPeriod;
  }

  getTargetMidi(detectedMidi) {
    if (this.mode === 'manual') {
      const keyOffset = KEY_OFFSETS[this.key] || 0;
      const intervals = SCALE_INTERVALS[this.scale] || SCALE_INTERVALS.chromatic;
      const baseMidi = 60 + keyOffset + intervals[this.manualNote % intervals.length];
      return baseMidi;
    }

    const keyOffset = KEY_OFFSETS[this.key] || 0;
    const intervals = SCALE_INTERVALS[this.scale] || SCALE_INTERVALS.chromatic;
    const octave = Math.floor(detectedMidi / 12);
    const noteInOctave = ((detectedMidi % 12) - keyOffset + 12) % 12;

    let closestInterval = intervals[0];
    let minDist = 12;
    for (const interval of intervals) {
      const dist = Math.abs(noteInOctave - interval);
      if (dist < minDist) {
        minDist = dist;
        closestInterval = interval;
      }
    }

    return octave * 12 + keyOffset + closestInterval;
  }

  pitchShiftSample(input) {
    const delayLen = this.delayBuffer.length;
    this.delayBuffer[this.delayIndex] = input;

    const shift = this.pitchShift;
    this.readIndex += shift;
    if (this.readIndex >= delayLen) this.readIndex -= delayLen;
    if (this.readIndex < 0) this.readIndex += delayLen;

    const idx = Math.floor(this.readIndex);
    const frac = this.readIndex - idx;
    const nextIdx = (idx + 1) % delayLen;
    const output = this.delayBuffer[idx] * (1 - frac) + this.delayBuffer[nextIdx] * frac;

    this.delayIndex = (this.delayIndex + 1) % delayLen;
    return output;
  }

  process(inputs, outputs) {
    const input = inputs[0];
    const output = outputs[0];

    if (!input || !input[0] || !output || !output[0]) return true;

    const inputChannel = input[0];
    const outputChannel = output[0];

    for (let i = 0; i < inputChannel.length; i++) {
      this.buffer[this.bufferIndex] = inputChannel[i];
      this.bufferIndex++;

      if (this.bufferIndex >= this.bufferSize) {
        this.bufferIndex = 0;
        const pitch = this.detectPitch(this.buffer);
        if (pitch > 0 && this.enabled) {
          const detectedMidi = this.freqToMidi(pitch);
          const targetMidi = this.getTargetMidi(detectedMidi);
          const targetFreq = this.midiToFreq(targetMidi);
          const shiftRatio = targetFreq / pitch;

          const noteIdx = Math.round(detectedMidi) % 12;
          this.detectedNote = NOTE_NAMES[noteIdx];
          this.detectedPitch = pitch;

          const blend = this.strength * (this.mode === 'auto' ? 1 : this.strength);
          this.targetShift = 1 + (shiftRatio - 1) * Math.min(1, blend);

          this.port.postMessage({
            type: 'pitch',
            pitch,
            note: this.detectedNote,
            targetMidi,
          });
        } else if (!this.enabled) {
          this.targetShift = 1.0;
        }
      }

      const smoothRate = 0.01 + this.speed * 0.1;
      this.pitchShift += (this.targetShift - this.pitchShift) * smoothRate;

      if (this.enabled && Math.abs(this.pitchShift - 1) > 0.001) {
        const dry = inputChannel[i];
        const wet = this.pitchShiftSample(inputChannel[i]);
        const mix = this.strength;
        outputChannel[i] = dry * (1 - mix) + wet * mix;
      } else {
        outputChannel[i] = inputChannel[i];
      }
    }

    return true;
  }
}

registerProcessor('auto-tune-processor', AutoTuneProcessor);
