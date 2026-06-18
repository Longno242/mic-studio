import { useState, useEffect, useCallback } from 'react';
import {
  Headphones, Mic, Settings, Volume2, VolumeX, Radio, RefreshCw,
  Music2, SlidersHorizontal, Keyboard, Share2,
} from 'lucide-react';
import { PresetsPanel } from './PresetsPanel';
import { EffectsPanel } from './EffectsPanel';
import { AutoTunePanel } from './AutoTunePanel';
import { VirtualMicPanel } from './VirtualMicPanel';
import { SpectrumVisualizer } from './SpectrumVisualizer';
import { VUMeter, WaveformRing } from './VUMeter';
import { Slider } from './Slider';
import { getPresetById } from '../presets';
import type { AppSettings } from '../types';
import type { AudioEngine, LevelData } from '../audio/AudioEngine';

interface MainPanelProps {
  settings: AppSettings;
  onSettingsChange: (partial: Partial<AppSettings>) => void;
  engine: AudioEngine;
  engineReady: boolean;
}

type Tab = 'effects' | 'autotune' | 'virtualmic';

export function MainPanel({ settings, onSettingsChange, engine, engineReady }: MainPanelProps) {
  const [activeTab, setActiveTab] = useState<Tab>('effects');
  const [levels, setLevels] = useState<LevelData>({ input: 0, output: 0 });
  const [detectedNote, setDetectedNote] = useState('--');
  const [detectedPitch, setDetectedPitch] = useState(0);
  const [monitorOn, setMonitorOn] = useState(settings.monitorEnabled ?? true);
  const [showDeviceSettings, setShowDeviceSettings] = useState(false);
  const [devices, setDevices] = useState<{ inputs: MediaDeviceInfo[]; outputs: MediaDeviceInfo[] }>({ inputs: [], outputs: [] });
  const [inputSpectrum, setInputSpectrum] = useState<Uint8Array>(new Uint8Array(128));
  const [outputSpectrum, setOutputSpectrum] = useState<Uint8Array>(new Uint8Array(128));

  const activePreset = getPresetById(settings.activePresetId);

  useEffect(() => {
    const unsubLevels = engine.onLevels(setLevels);
    const unsubPitch = engine.onPitch((pitch, note) => { setDetectedPitch(pitch); setDetectedNote(note); });
    const unsubSpec = engine.onSpectrum((inp, out) => {
      setInputSpectrum(new Uint8Array(inp));
      setOutputSpectrum(new Uint8Array(out));
    });
    return () => { unsubLevels(); unsubPitch(); unsubSpec(); };
  }, [engine]);

  useEffect(() => {
    if (settings.monitorEnabled) { engine.setMonitor(true); setMonitorOn(true); }
    engine.setMonitorVolume(settings.monitorVolume ?? 85);
  }, [engine, settings.monitorEnabled, settings.monitorVolume]);

  useEffect(() => { engine.applyEffects(settings.effects); }, [engine, settings.effects]);
  useEffect(() => { engine.applyAutoTune(settings.autoTune); }, [engine, settings.autoTune]);

  useEffect(() => {
    engine.setVirtualMic(settings.virtualMicEnabled ?? false, settings.virtualMicDeviceId ?? '');
    engine.setVirtualMicVolume(settings.virtualMicVolume ?? 85);
  }, [engine, settings.virtualMicEnabled, settings.virtualMicDeviceId, settings.virtualMicVolume]);

  const toggleMonitor = useCallback(async () => {
    const next = !monitorOn;
    setMonitorOn(next);
    await engine.setMonitor(next);
    onSettingsChange({ monitorEnabled: next });
  }, [monitorOn, engine, onSettingsChange]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && e.target === document.body) {
        e.preventDefault();
        toggleMonitor();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleMonitor]);

  const loadDevices = useCallback(async () => {
    const all = await engine.enumerateDevices();
    setDevices({
      inputs: all.filter((d) => d.kind === 'audioinput'),
      outputs: all.filter((d) => d.kind === 'audiooutput'),
    });
  }, [engine]);

  useEffect(() => { if (showDeviceSettings) loadDevices(); }, [showDeviceSettings, loadDevices]);

  const noSignal = levels.input < 3;

  return (
    <div className="h-full flex flex-col mesh-bg">
      <header className="drag-region flex items-center justify-between px-5 h-11 border-b border-studio-border/80 bg-studio-panel/80 backdrop-blur-xl flex-shrink-0">
        <div className="flex items-center gap-3 no-drag">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-studio-accent to-studio-glow flex items-center justify-center shadow-glow">
            <Radio className="w-4 h-4 text-white" />
          </div>
          <div>
            <span className="text-sm font-bold text-white">Mic Studio</span>
            <span className="text-[10px] text-slate-500 ml-2 font-mono">PRO</span>
          </div>
          {engineReady && (
            <span className="flex items-center gap-1.5 text-xs text-studio-success bg-studio-success/10 px-2 py-0.5 rounded-full border border-studio-success/20">
              <span className="w-1.5 h-1.5 rounded-full bg-studio-success animate-pulse" />
              LIVE
            </span>
          )}
          {activePreset && (
            <span className="text-xs text-slate-400 hidden sm:inline">
              {activePreset.emoji} {activePreset.name}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 no-drag">
          <span className="text-[10px] text-slate-600 hidden md:flex items-center gap-1">
            <Keyboard className="w-3 h-3" /> Space = monitor
          </span>
          <button onClick={() => setShowDeviceSettings(true)} className="p-2 rounded-lg hover:bg-studio-card text-slate-400 hover:text-white transition-colors" title="Devices">
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside className="w-80 border-r border-studio-border/80 bg-studio-panel/60 backdrop-blur-sm p-5 flex flex-col gap-4 flex-shrink-0 overflow-y-auto">
          <button
            onClick={toggleMonitor}
            className={`relative w-full py-5 rounded-2xl font-bold text-sm transition-all overflow-hidden border ${
              monitorOn
                ? 'bg-gradient-to-br from-studio-accent via-studio-glow to-studio-cyan text-white border-transparent shadow-glow-lg'
                : 'glass-card text-slate-300 hover:text-white border-studio-border hover:border-studio-accent/40'
            }`}
          >
            <div className="flex flex-col items-center gap-2 relative z-10">
              {monitorOn ? <Volume2 className="w-7 h-7" /> : <VolumeX className="w-7 h-7" />}
              <span className="text-base">{monitorOn ? 'Monitoring ON' : 'Hear Yourself'}</span>
              <span className="text-[11px] font-normal opacity-75">Tap or press Space</span>
            </div>
          </button>

          <div className="glass-card rounded-xl p-3">
            <Slider
              label="Monitor Volume"
              value={settings.monitorVolume ?? 85}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => {
                engine.setMonitorVolume(v);
                onSettingsChange({ monitorVolume: v });
              }}
              disabled={!monitorOn}
            />
          </div>

          <WaveformRing levels={levels} />

          <VUMeter levels={levels} label="Input" variant="input" />
          <VUMeter levels={levels} label="Output" variant="output" />

          {noSignal && (
            <div className="rounded-xl p-3 bg-studio-warning/10 border border-studio-warning/30 text-studio-warning text-xs text-center">
              No mic signal — check device or speak louder
            </div>
          )}

          <div className="glass-card rounded-xl p-4 mt-auto">
            <h4 className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest mb-2">FX Chain</h4>
            <div className="flex flex-wrap gap-1.5">
              {settings.effects.noiseSuppression && <Tag label="Suppress" />}
              {settings.effects.noiseGate && <Tag label="Gate" />}
              {settings.effects.compressor && <Tag label="Comp" color="glow" />}
              {settings.effects.warmth && <Tag label="Warmth" color="warning" />}
              {settings.effects.limiter && <Tag label="Limit" color="success" />}
              {settings.autoTune.enabled && <Tag label="Tune" color="cyan" />}
            </div>
          </div>
        </aside>

        <main className="flex-1 flex flex-col overflow-hidden">
          <div className="p-4 pb-0 flex-shrink-0">
            <SpectrumVisualizer
              inputSpectrum={inputSpectrum}
              outputSpectrum={outputSpectrum}
              isActive={engineReady && levels.input > 1}
            />
          </div>

          <div className="flex border-b border-studio-border/80 px-4 mt-3 flex-shrink-0">
            {([
              { id: 'effects' as Tab, label: 'Voice Processing', icon: SlidersHorizontal },
              { id: 'autotune' as Tab, label: 'Auto-Tune', icon: Music2 },
              { id: 'virtualmic' as Tab, label: 'Virtual Mic', icon: Share2 },
            ]).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold transition-all ${
                  activeTab === id ? 'tab-active text-white' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
                {id === 'autotune' && settings.autoTune.enabled && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                )}
                {id === 'virtualmic' && settings.virtualMicEnabled && (
                  <span className="w-2 h-2 rounded-full bg-studio-cyan animate-pulse" />
                )}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {activeTab === 'effects' && (
              <>
                <PresetsPanel
                  activePresetId={settings.activePresetId}
                  onSelect={(id, effects, autoTune) => onSettingsChange({ activePresetId: id, effects, autoTune })}
                />
                <EffectsPanel
                  effects={settings.effects}
                  onChange={(effects) => onSettingsChange({ effects, activePresetId: 'custom' })}
                />
              </>
            )}
            {activeTab === 'autotune' && (
              <AutoTunePanel
                autoTune={settings.autoTune}
                onChange={(autoTune) => onSettingsChange({ autoTune, activePresetId: 'custom' })}
                detectedNote={detectedNote}
                detectedPitch={detectedPitch}
              />
            )}
            {activeTab === 'virtualmic' && (
              <VirtualMicPanel
                enabled={settings.virtualMicEnabled ?? false}
                deviceId={settings.virtualMicDeviceId ?? ''}
                volume={settings.virtualMicVolume ?? 85}
                engine={engine}
                onChange={(partial) => onSettingsChange(partial)}
              />
            )}
          </div>
        </main>
      </div>

      {showDeviceSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md no-drag" onClick={() => setShowDeviceSettings(false)}>
          <div className="glass-card-premium rounded-2xl p-6 w-full max-w-md mx-4 animate-slide-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-white">Audio Devices</h2>
              <button onClick={loadDevices} className="p-2 rounded-lg hover:bg-studio-card text-slate-400 hover:text-white"><RefreshCw className="w-4 h-4" /></button>
            </div>
            <div className="space-y-4">
              <DeviceSelect icon={<Mic className="w-4 h-4 text-studio-accent" />} label="Microphone" value={settings.micDeviceId} devices={devices.inputs} onChange={(id) => { onSettingsChange({ micDeviceId: id }); engine.changeMic(id); }} />
              <DeviceSelect icon={<Headphones className="w-4 h-4 text-studio-cyan" />} label="Headphones" value={settings.outputDeviceId} devices={devices.outputs} onChange={(id) => { onSettingsChange({ outputDeviceId: id }); engine.changeOutput(id); }} />
            </div>
            <button onClick={() => setShowDeviceSettings(false)} className="w-full mt-5 py-3 rounded-xl text-sm font-semibold bg-gradient-to-r from-studio-accent to-studio-glow text-white">
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Tag({ label, color = 'accent' }: { label: string; color?: string }) {
  const colors: Record<string, string> = {
    accent: 'bg-studio-accent/20 text-studio-accent',
    glow: 'bg-studio-glow/20 text-studio-glow',
    success: 'bg-studio-success/20 text-studio-success',
    warning: 'bg-studio-warning/20 text-studio-warning',
    cyan: 'bg-studio-cyan/20 text-studio-cyan',
  };
  return <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${colors[color]}`}>{label}</span>;
}

function DeviceSelect({ icon, label, value, devices, onChange }: {
  icon: React.ReactNode; label: string; value: string;
  devices: MediaDeviceInfo[]; onChange: (id: string) => void;
}) {
  return (
    <div>
      <label className="flex items-center gap-2 text-sm text-slate-300 mb-2">{icon}{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full bg-studio-card border border-studio-border rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-studio-accent">
        {devices.map((d) => <option key={d.deviceId} value={d.deviceId}>{d.label || d.deviceId.slice(0, 12)}</option>)}
      </select>
    </div>
  );
}
