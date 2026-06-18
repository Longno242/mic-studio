import type { ReactNode } from 'react';
import { Slider } from './Slider';
import { Toggle } from './Toggle';
import type { EffectSettings } from '../types';
import { Waves, Shield, Sliders, Sparkles } from 'lucide-react';

interface EffectsPanelProps {
  effects: EffectSettings;
  onChange: (effects: EffectSettings) => void;
}

function Section({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <div className="glass-card rounded-xl p-4 space-y-3">
      <div className="flex items-center gap-2 mb-1">
        {icon}
        <h3 className="text-sm font-semibold text-white">{title}</h3>
      </div>
      {children}
    </div>
  );
}

export function EffectsPanel({ effects, onChange }: EffectsPanelProps) {
  const update = (partial: Partial<EffectSettings>) => onChange({ ...effects, ...partial });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Section title="Gain" icon={<Sliders className="w-4 h-4 text-studio-accent" />}>
        <Slider label="Input Gain" value={effects.inputGain} min={-20} max={20} unit=" dB" onChange={(v) => update({ inputGain: v })} />
        <Slider label="Output Gain" value={effects.outputGain} min={-20} max={20} unit=" dB" onChange={(v) => update({ outputGain: v })} />
      </Section>

      <Section title="Voice Suppression" icon={<Shield className="w-4 h-4 text-studio-cyan" />}>
        <Toggle label="Noise Suppression" enabled={effects.noiseSuppression} onChange={(v) => update({ noiseSuppression: v })} />
        <Slider label="Suppression Strength" value={effects.noiseSuppressionStrength} min={0} max={100} unit="%" onChange={(v) => update({ noiseSuppressionStrength: v })} disabled={!effects.noiseSuppression} />
        <Toggle label="Noise Gate" enabled={effects.noiseGate} onChange={(v) => update({ noiseGate: v })} />
        <Slider label="Gate Threshold" value={effects.noiseGateThreshold} min={-60} max={-10} unit=" dB" onChange={(v) => update({ noiseGateThreshold: v })} disabled={!effects.noiseGate} />
        <Toggle label="High-Pass Filter" enabled={effects.highPass} onChange={(v) => update({ highPass: v })} />
        <Slider label="High-Pass Freq" value={effects.highPassFreq} min={40} max={200} unit=" Hz" onChange={(v) => update({ highPassFreq: v })} disabled={!effects.highPass} />
      </Section>

      <Section title="Dynamics" icon={<Waves className="w-4 h-4 text-studio-glow" />}>
        <Toggle label="Compressor" enabled={effects.compressor} onChange={(v) => update({ compressor: v })} />
        <Slider label="Threshold" value={effects.compressorThreshold} min={-40} max={0} unit=" dB" onChange={(v) => update({ compressorThreshold: v })} disabled={!effects.compressor} />
        <Slider label="Ratio" value={effects.compressorRatio} min={1} max={12} unit=":1" onChange={(v) => update({ compressorRatio: v })} disabled={!effects.compressor} />
        <Toggle label="De-Esser" enabled={effects.deEsser} onChange={(v) => update({ deEsser: v })} />
        <Slider label="De-Ess Amount" value={effects.deEsserAmount} min={0} max={100} unit="%" onChange={(v) => update({ deEsserAmount: v })} disabled={!effects.deEsser} />
        <Toggle label="Limiter" enabled={effects.limiter} onChange={(v) => update({ limiter: v })} />
      </Section>

      <Section title="Tone & Color" icon={<Sparkles className="w-4 h-4 text-studio-warning" />}>
        <Slider label="Presence (3.2 kHz)" value={effects.presence} min={-6} max={10} unit=" dB" onChange={(v) => update({ presence: v })} />
        <Toggle label="Warmth / Saturation" enabled={effects.warmth} onChange={(v) => update({ warmth: v })} />
        <Slider label="Warmth Amount" value={effects.warmthAmount} min={0} max={100} unit="%" onChange={(v) => update({ warmthAmount: v })} disabled={!effects.warmth} />
        <Slider label="Low EQ" value={effects.eqLow} min={-12} max={12} unit=" dB" onChange={(v) => update({ eqLow: v })} />
        <Slider label="Mid EQ" value={effects.eqMid} min={-12} max={12} unit=" dB" onChange={(v) => update({ eqMid: v })} />
        <Slider label="High EQ" value={effects.eqHigh} min={-12} max={12} unit=" dB" onChange={(v) => update({ eqHigh: v })} />
      </Section>
    </div>
  );
}
