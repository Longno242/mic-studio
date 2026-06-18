class NoiseSuppressorProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.enabled = true;
    this.strength = 0.85;

    this.noiseFloor = 0.001;
    this.smoothedLevel = 0.001;
    this.smoothedHF = 0.001;
    this.hfFloor = 0.0005;

    // Simple high-frequency noise estimator state
    this.prevSample = 0;
    this.hfEnergy = 0;

    this.port.onmessage = (e) => {
      if (e.data.type === 'update') {
        this.enabled = e.data.enabled;
        this.strength = e.data.strength;
      }
    };
  }

  smooth(current, target, attack, release) {
    const coeff = target > current ? attack : release;
    return current + (target - current) * coeff;
  }

  process(inputs, outputs) {
    const input = inputs[0]?.[0];
    const output = outputs[0]?.[0];
    if (!input || !output) return true;

    const str = this.strength;

    for (let i = 0; i < input.length; i++) {
      let sample = input[i];
      const abs = Math.abs(sample);

      // HF derivative = hiss / keyboard noise indicator
      const hf = Math.abs(sample - this.prevSample);
      this.prevSample = sample;
      this.hfEnergy = this.hfEnergy * 0.9 + hf * 0.1;

      this.smoothedLevel = this.smooth(this.smoothedLevel, abs, 0.15, 0.02);
      this.smoothedHF = this.smooth(this.smoothedHF, this.hfEnergy, 0.1, 0.03);

      if (this.smoothedLevel < this.noiseFloor * 2.5) {
        this.noiseFloor = this.noiseFloor * 0.9995 + this.smoothedLevel * 0.0005;
      }
      if (this.smoothedHF < this.hfFloor * 2) {
        this.hfFloor = this.hfFloor * 0.999 + this.smoothedHF * 0.001;
      }

      if (!this.enabled) {
        output[i] = sample;
        continue;
      }

      const floor = Math.max(this.noiseFloor, 0.00015);
      const snr = this.smoothedLevel / floor;

      // Broadband noise gate with soft knee
      let gain = 1;
      if (snr < 6) {
        const t = Math.max(0, Math.min(1, (snr - 0.4) / 5.6));
        const knee = t * t * t * (t * (t * 6 - 15) + 10); // smootherstep
        gain = 1 - str * (1 - knee);
        gain = Math.max(0.01, gain);
      }

      // Attenuate HF noise when voice energy is low
      const hfSnr = this.smoothedHF / Math.max(this.hfFloor, 0.0001);
      if (hfSnr < 3 && snr < 4) {
        const hfCut = 1 - str * 0.4 * (1 - hfSnr / 3);
        sample = sample * hfCut + sample * 0.7 * (1 - hfCut);
      }

      // Silence pure noise bursts
      if (abs < floor * 1.5 && snr < 2) {
        gain = Math.min(gain, 0.03 + (1 - str) * 0.2);
      }

      output[i] = sample * gain;
    }

    return true;
  }
}

registerProcessor('noise-suppressor-processor', NoiseSuppressorProcessor);
