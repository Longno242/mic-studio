import { Slider } from './Slider';
import { Toggle } from './Toggle';
import type { AutoTuneSettings } from '../types';
import { NOTE_NAMES } from '../types';
import { Music, Zap } from 'lucide-react';

interface AutoTunePanelProps {
  autoTune: AutoTuneSettings;
  onChange: (settings: AutoTuneSettings) => void;
  detectedNote?: string;
  detectedPitch?: number;
}

export function AutoTunePanel({
  autoTune,
  onChange,
  detectedNote = '--',
  detectedPitch = 0,
}: AutoTunePanelProps) {
  const update = (partial: Partial<AutoTuneSettings>) => {
    onChange({ ...autoTune, ...partial });
  };

  return (
    <div className="space-y-4">
      <div className="glass-card rounded-xl p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Music className="w-4 h-4 text-studio-glow" />
            <h3 className="text-sm font-semibold text-white">Auto-Tune</h3>
          </div>
          <Toggle
            enabled={autoTune.enabled}
            onChange={(v) => update({ enabled: v })}
          />
        </div>

        {autoTune.enabled && (
          <>
            {/* Live pitch display */}
            <div className="flex items-center justify-center gap-6 py-4 rounded-xl bg-studio-bg/60 border border-studio-border">
              <div className="text-center">
                <div className="text-3xl font-bold text-white font-mono">
                  {detectedNote}
                </div>
                <div className="text-xs text-slate-500 mt-1">Detected</div>
              </div>
              {detectedPitch > 0 && (
                <div className="text-center">
                  <div className="text-lg font-mono text-studio-accent">
                    {detectedPitch.toFixed(0)} Hz
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Pitch</div>
                </div>
              )}
            </div>

            {/* Mode selector */}
            <div>
              <span className="text-xs text-slate-400 mb-2 block">Mode</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => update({ mode: 'auto' })}
                  className={`py-2.5 rounded-xl text-sm font-medium transition-all ${
                    autoTune.mode === 'auto'
                      ? 'bg-gradient-to-r from-studio-accent to-studio-glow text-white shadow-glow'
                      : 'bg-studio-card border border-studio-border text-slate-400 hover:text-white'
                  }`}
                >
                  <Zap className="w-4 h-4 inline mr-1.5" />
                  Auto Correct
                </button>
                <button
                  onClick={() => update({ mode: 'manual' })}
                  className={`py-2.5 rounded-xl text-sm font-medium transition-all ${
                    autoTune.mode === 'manual'
                      ? 'bg-gradient-to-r from-studio-accent to-studio-glow text-white shadow-glow'
                      : 'bg-studio-card border border-studio-border text-slate-400 hover:text-white'
                  }`}
                >
                  Manual Note
                </button>
              </div>
            </div>

            <Slider
              label="Correction Strength"
              value={autoTune.strength}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => update({ strength: v })}
            />
            <Slider
              label="Retune Speed"
              value={autoTune.speed}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => update({ speed: v })}
            />

            {/* Key & Scale */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-xs text-slate-400 mb-1.5 block">Key</span>
                <select
                  value={autoTune.key}
                  onChange={(e) => update({ key: e.target.value })}
                  className="w-full bg-studio-card border border-studio-border rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-studio-accent"
                >
                  {NOTE_NAMES.map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
              <div>
                <span className="text-xs text-slate-400 mb-1.5 block">Scale</span>
                <select
                  value={autoTune.scale}
                  onChange={(e) => update({ scale: e.target.value as AutoTuneSettings['scale'] })}
                  className="w-full bg-studio-card border border-studio-border rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-studio-accent"
                >
                  <option value="chromatic">Chromatic</option>
                  <option value="major">Major</option>
                  <option value="minor">Minor</option>
                </select>
              </div>
            </div>

            {autoTune.mode === 'manual' && (
              <div>
                <span className="text-xs text-slate-400 mb-1.5 block">Target Note</span>
                <div className="grid grid-cols-6 gap-1.5">
                  {NOTE_NAMES.map((note, i) => (
                    <button
                      key={note}
                      onClick={() => update({ retuneNote: i })}
                      className={`py-2 rounded-lg text-xs font-mono font-medium transition-all ${
                        autoTune.retuneNote === i
                          ? 'bg-studio-accent text-white'
                          : 'bg-studio-card border border-studio-border text-slate-400 hover:text-white'
                      }`}
                    >
                      {note}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
