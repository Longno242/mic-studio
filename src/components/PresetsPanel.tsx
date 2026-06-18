import { MIC_PRESETS } from '../presets';
import type { EffectSettings, AutoTuneSettings } from '../types';

interface PresetsPanelProps {
  activePresetId: string;
  onSelect: (presetId: string, effects: EffectSettings, autoTune: AutoTuneSettings) => void;
}

export function PresetsPanel({ activePresetId, onSelect }: PresetsPanelProps) {
  return (
    <div className="glass-card-premium rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-bold text-white">Voice Presets</h3>
          <p className="text-xs text-slate-500 mt-0.5">Instant pro sound profiles</p>
        </div>
        {activePresetId === 'custom' && (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-studio-accent/20 text-studio-accent border border-studio-accent/30">
            Custom
          </span>
        )}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2.5">
        {MIC_PRESETS.map((preset) => {
          const active = activePresetId === preset.id;
          return (
            <button
              key={preset.id}
              onClick={() => onSelect(preset.id, preset.effects, preset.autoTune)}
              className={`relative preset-card rounded-xl p-3 text-left ${active ? 'active' : ''}`}
            >
              <div className={`absolute inset-0 rounded-xl bg-gradient-to-br ${preset.gradient} opacity-50 pointer-events-none`} />
              <div className="relative">
                <span className="text-2xl block mb-1.5">{preset.emoji}</span>
                <span className={`text-sm font-bold block ${active ? 'text-white' : 'text-slate-200'}`}>
                  {preset.name}
                </span>
                <span className="text-[10px] text-slate-500 leading-tight block mt-0.5 line-clamp-2">
                  {preset.description}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
