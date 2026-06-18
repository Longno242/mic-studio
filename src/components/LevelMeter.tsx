import { useEffect, useRef } from 'react';
import type { LevelData } from '../audio/AudioEngine';

interface LevelMeterProps {
  levels: LevelData;
  label: string;
  color?: string;
}

export function LevelMeter({ levels, label, color = 'from-studio-accent to-studio-glow' }: LevelMeterProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const historyRef = useRef<number[]>([]);

  const value = label === 'Input' ? levels.input : levels.output;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const history = historyRef.current;
    history.push(value);
    if (history.length > 60) history.shift();

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const barWidth = w / 60;
    history.forEach((v, i) => {
      const barH = (v / 100) * h;
      const gradient = ctx.createLinearGradient(0, h, 0, h - barH);
      gradient.addColorStop(0, '#6366f1');
      gradient.addColorStop(0.6, '#8b5cf6');
      gradient.addColorStop(0.8, '#f59e0b');
      gradient.addColorStop(1, '#ef4444');
      ctx.fillStyle = gradient;
      ctx.fillRect(i * barWidth, h - barH, barWidth - 1, barH);
    });
  }, [value]);

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">{label}</span>
        <span className="text-xs font-mono text-slate-500">{Math.round(value)}%</span>
      </div>
      <div className="relative h-2 bg-studio-border rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${color} transition-all duration-75`}
          style={{ width: `${value}%` }}
        />
      </div>
      <canvas
        ref={canvasRef}
        width={240}
        height={32}
        className="w-full h-8 rounded-lg opacity-60"
      />
    </div>
  );
}
