import { useEffect, useState, useCallback } from 'react';
import { Radio, Download, ExternalLink, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Toggle } from './Toggle';
import { Slider } from './Slider';
import { AudioEngine } from '../audio/AudioEngine';
import { isVirtualCableDevice, getVirtualMicInputHint, VB_CABLE_DOWNLOAD_URL } from '../utils/audioDevices';

interface VirtualMicPanelProps {
  enabled: boolean;
  deviceId: string;
  volume: number;
  onChange: (partial: { virtualMicEnabled?: boolean; virtualMicDeviceId?: string; virtualMicVolume?: number }) => void;
  engine: AudioEngine;
}

export function VirtualMicPanel({ enabled, deviceId, volume, onChange, engine }: VirtualMicPanelProps) {
  const [outputs, setOutputs] = useState<MediaDeviceInfo[]>([]);
  const virtualOutputs = outputs.filter((d) => isVirtualCableDevice(d.label));

  const loadDevices = useCallback(async () => {
    const all = await engine.enumerateDevices();
    setOutputs(all.filter((d) => d.kind === 'audiooutput'));
  }, [engine]);

  useEffect(() => { loadDevices(); }, [loadDevices]);

  const selected = outputs.find((d) => d.deviceId === deviceId);
  const hasCable = virtualOutputs.length > 0;

  const openDownload = () => {
    window.electronAPI?.openExternal(VB_CABLE_DOWNLOAD_URL) ?? window.open(VB_CABLE_DOWNLOAD_URL, '_blank');
  };

  const handleToggle = async (on: boolean) => {
    onChange({ virtualMicEnabled: on });
    await engine.setVirtualMic(on, deviceId);
  };

  const handleDevice = async (id: string) => {
    onChange({ virtualMicDeviceId: id, virtualMicEnabled: true });
    await engine.setVirtualMic(true, id);
  };

  const handleVolume = (v: number) => {
    onChange({ virtualMicVolume: v });
    engine.setVirtualMicVolume(v);
  };

  return (
    <div className="space-y-4">
      <div className="glass-card-premium rounded-2xl p-5 border-studio-cyan/20">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-studio-cyan/30 to-studio-accent/30 flex items-center justify-center flex-shrink-0">
            <Radio className="w-6 h-6 text-studio-cyan" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-white">Mic Studio Virtual Output</h3>
            <p className="text-sm text-slate-400 mt-1 leading-relaxed">
              Send your processed voice to a virtual cable so Discord, OBS, Zoom, and games can use it as your microphone.
            </p>
          </div>
          <Toggle enabled={enabled} onChange={handleToggle} disabled={!deviceId && !hasCable} />
        </div>

        {enabled && deviceId && (
          <div className="mt-4 flex items-center gap-2 px-3 py-2 rounded-xl bg-studio-success/10 border border-studio-success/30 text-studio-success text-sm">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            Virtual mic is live — other apps can hear your processed voice
          </div>
        )}
      </div>

      {!hasCable && (
        <div className="glass-card rounded-xl p-5 border-studio-warning/30">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-studio-warning flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-semibold text-white text-sm">Install a virtual audio cable (one-time)</h4>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Windows needs a free virtual cable driver. We recommend <strong className="text-slate-300">VB-Audio Virtual Cable</strong> — it creates a fake mic other programs can use.
              </p>
              <button
                onClick={openDownload}
                className="mt-3 flex items-center gap-2 px-4 py-2 rounded-lg bg-studio-accent/20 text-studio-accent hover:bg-studio-accent/30 text-sm font-semibold transition-colors"
              >
                <Download className="w-4 h-4" />
                Download VB-Audio Cable (free)
                <ExternalLink className="w-3 h-3 opacity-60" />
              </button>
              <p className="text-[11px] text-slate-500 mt-2">Install it, restart this app, then pick &quot;CABLE Input&quot; below.</p>
            </div>
          </div>
        </div>
      )}

      <div className="glass-card rounded-xl p-5 space-y-4">
        <h4 className="text-sm font-semibold text-white">Virtual cable output</h4>
        <p className="text-xs text-slate-500">Select the <span className="text-studio-cyan">Input</span> side of your virtual cable (e.g. &quot;CABLE Input&quot;)</p>

        <select
          value={deviceId}
          onChange={(e) => handleDevice(e.target.value)}
          className="w-full bg-studio-card border border-studio-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-studio-cyan"
        >
          <option value="">— Select virtual cable —</option>
          {virtualOutputs.length > 0 && (
            <optgroup label="Virtual cables detected">
              {virtualOutputs.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>{d.label}</option>
              ))}
            </optgroup>
          )}
          {outputs.filter((d) => !isVirtualCableDevice(d.label)).length > 0 && (
            <optgroup label="All outputs">
              {outputs.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>{d.label || d.deviceId.slice(0, 16)}</option>
              ))}
            </optgroup>
          )}
        </select>

        <Slider
          label="Virtual Mic Volume"
          value={volume}
          min={0}
          max={100}
          unit="%"
          onChange={handleVolume}
          disabled={!enabled}
        />
      </div>

      <div className="glass-card rounded-xl p-5">
        <h4 className="text-sm font-semibold text-white mb-3">Setup in other apps</h4>
        <ol className="space-y-3 text-sm text-slate-400">
          <li className="flex gap-3">
            <span className="w-6 h-6 rounded-full bg-studio-accent/20 text-studio-accent text-xs font-bold flex items-center justify-center flex-shrink-0">1</span>
            <span>Turn on <strong className="text-white">Virtual Mic</strong> above and select <strong className="text-white">CABLE Input</strong></span>
          </li>
          <li className="flex gap-3">
            <span className="w-6 h-6 rounded-full bg-studio-accent/20 text-studio-accent text-xs font-bold flex items-center justify-center flex-shrink-0">2</span>
            <span>In Discord / OBS / your game, set microphone to:
              <code className="block mt-1 px-2 py-1 rounded bg-studio-bg text-studio-cyan text-xs font-mono">
                {selected ? getVirtualMicInputHint(selected.label) : 'CABLE Output (VB-Audio Virtual Cable)'}
              </code>
            </span>
          </li>
          <li className="flex gap-3">
            <span className="w-6 h-6 rounded-full bg-studio-accent/20 text-studio-accent text-xs font-bold flex items-center justify-center flex-shrink-0">3</span>
            <span>Keep Mic Studio running — it processes your voice in real time</span>
          </li>
        </ol>
      </div>
    </div>
  );
}
