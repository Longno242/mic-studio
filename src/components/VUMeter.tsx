import { useEffect, useRef } from 'react';
import type { LevelData } from '../audio/AudioEngine';

interface VUMeterProps {
  levels: LevelData;
  label: string;
  variant?: 'input' | 'output';
}

export function VUMeter({ levels, label, variant = 'input' }: VUMeterProps) {
  const value = variant === 'input' ? levels.input : levels.output;
  const segments = 24;
  const active = Math.round((value / 100) * segments);

  const getColor = (i: number) => {
    const pct = i / segments;
    if (pct > 0.85) return 'bg-studio-danger shadow-[0_0_6px_rgba(248,113,113,0.6)]';
    if (pct > 0.7) return 'bg-studio-warning shadow-[0_0_6px_rgba(251,191,36,0.5)]';
    if (pct > 0.45) return 'bg-studio-glow';
    return 'bg-studio-accent';
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest">{label}</span>
        <span className="text-xs font-mono text-slate-400">{Math.round(value)}%</span>
      </div>
      <div className="flex gap-[3px] h-8 items-end">
        {Array.from({ length: segments }, (_, i) => (
          <div
            key={i}
            className={`flex-1 rounded-sm transition-all duration-75 ${
              i < active ? getColor(i) : 'bg-studio-border/60'
            }`}
            style={{ height: `${40 + (i / segments) * 60}%` }}
          />
        ))}
      </div>
    </div>
  );
}

interface WaveformProps {
  levels: LevelData;
}

export function WaveformRing({ levels }: WaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const historyRef = useRef<number[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const history = historyRef.current;
    history.push(levels.output);
    if (history.length > 120) history.shift();

    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const baseR = Math.min(w, h) * 0.32;

    ctx.clearRect(0, 0, w, h);

    // Outer glow ring
    const glow = ctx.createRadialGradient(cx, cy, baseR * 0.5, cx, cy, baseR * 1.4);
    glow.addColorStop(0, 'rgba(124,108,255,0.08)');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Waveform circle
    ctx.beginPath();
    const steps = history.length;
    for (let i = 0; i <= steps; i++) {
      const val = history[i] ?? 0;
      const angle = (i / steps) * Math.PI * 2 - Math.PI / 2;
      const r = baseR + (val / 100) * baseR * 0.45;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();

    const stroke = ctx.createLinearGradient(0, 0, w, h);
    stroke.addColorStop(0, '#7c6cff');
    stroke.addColorStop(0.5, '#c084fc');
    stroke.addColorStop(1, '#22d3ee');
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.5;
    ctx.shadowColor = 'rgba(124,108,255,0.5)';
    ctx.shadowBlur = 12;
    ctx.stroke();

    // Center level
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 22px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(levels.output)}`, cx, cy - 6);
    ctx.fillStyle = 'rgba(148,163,184,0.7)';
    ctx.font = '10px Inter, sans-serif';
    ctx.fillText('OUTPUT', cx, cy + 14);
  }, [levels]);

  return (
    <canvas ref={canvasRef} width={160} height={160} className="w-full max-w-[160px] mx-auto" />
  );
}
