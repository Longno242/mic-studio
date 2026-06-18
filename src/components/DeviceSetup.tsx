import { useState, useEffect } from 'react';
import { Mic, Headphones, ChevronRight, Radio, AlertCircle, Sparkles } from 'lucide-react';
import { AudioEngine } from '../audio/AudioEngine';

interface DeviceSetupProps {
  onComplete: (micId: string, outputId: string) => void;
  savedMicId?: string;
  savedOutputId?: string;
  error?: string | null;
}

export function DeviceSetup({ onComplete, savedMicId, savedOutputId, error }: DeviceSetupProps) {
  const [mics, setMics] = useState<MediaDeviceInfo[]>([]);
  const [outputs, setOutputs] = useState<MediaDeviceInfo[]>([]);
  const [selectedMic, setSelectedMic] = useState(savedMicId || '');
  const [selectedOutput, setSelectedOutput] = useState(savedOutputId || '');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDevices() {
      setLoading(true);
      const devices = await AudioEngine.getInstance().enumerateDevices();
      const audioInputs = devices.filter((d) => d.kind === 'audioinput');
      const audioOutputs = devices.filter((d) => d.kind === 'audiooutput');
      setMics(audioInputs);
      setOutputs(audioOutputs);
      if (!selectedMic && audioInputs.length > 0) setSelectedMic(audioInputs[0].deviceId);
      if (!selectedOutput && audioOutputs.length > 0) setSelectedOutput(audioOutputs[0].deviceId);
      setLoading(false);
    }
    loadDevices();
  }, []);

  const canStart = selectedMic && selectedOutput && !loading;

  return (
    <div className="h-full flex items-center justify-center mesh-bg relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/5 w-[500px] h-[500px] bg-studio-accent/15 rounded-full blur-[100px] animate-float" />
        <div className="absolute bottom-1/4 right-1/5 w-[400px] h-[400px] bg-studio-glow/12 rounded-full blur-[80px] animate-float" style={{ animationDelay: '2s' }} />
      </div>

      <div className="relative z-10 w-full max-w-md mx-4 animate-slide-up">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-studio-accent via-studio-glow to-studio-cyan mb-5 shadow-glow-lg">
            <Radio className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-black text-white mb-2 tracking-tight">
            Mic <span className="shimmer-text">Studio</span>
          </h1>
          <p className="text-slate-400 text-sm flex items-center justify-center gap-1.5">
            <Sparkles className="w-4 h-4 text-studio-glow" />
            Professional voice processing suite
          </p>
        </div>

        <div className="glass-card-premium rounded-2xl p-6 space-y-5">
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-2">
              <Mic className="w-4 h-4 text-studio-accent" /> Microphone
            </label>
            <select value={selectedMic} onChange={(e) => setSelectedMic(e.target.value)} disabled={loading}
              className="w-full bg-studio-card border border-studio-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-studio-accent transition-colors cursor-pointer">
              {mics.map((d) => <option key={d.deviceId} value={d.deviceId}>{d.label || `Mic ${d.deviceId.slice(0, 8)}`}</option>)}
            </select>
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-2">
              <Headphones className="w-4 h-4 text-studio-cyan" /> Headphones
            </label>
            <select value={selectedOutput} onChange={(e) => setSelectedOutput(e.target.value)} disabled={loading}
              className="w-full bg-studio-card border border-studio-border rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-studio-accent transition-colors cursor-pointer">
              {outputs.map((d) => <option key={d.deviceId} value={d.deviceId}>{d.label || `Output ${d.deviceId.slice(0, 8)}`}</option>)}
            </select>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /><span>{error}</span>
            </div>
          )}

          <button onClick={() => canStart && onComplete(selectedMic, selectedOutput)} disabled={!canStart}
            className="w-full flex items-center justify-center gap-2 py-4 rounded-xl font-bold text-white bg-gradient-to-r from-studio-accent via-studio-glow to-studio-cyan hover:opacity-90 disabled:opacity-40 transition-all shadow-glow hover:shadow-glow-lg">
            {loading ? 'Detecting devices...' : 'Launch Studio'}
            {!loading && <ChevronRight className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
