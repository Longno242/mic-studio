import { useEffect, useRef } from 'react';

interface SpectrumVisualizerProps {
  inputSpectrum: Uint8Array;
  outputSpectrum: Uint8Array;
  isActive: boolean;
}

export function SpectrumVisualizer({ inputSpectrum, outputSpectrum, isActive }: SpectrumVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Background grid
      ctx.strokeStyle = 'rgba(37, 37, 56, 0.5)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        const y = (h / 4) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const barCount = Math.min(inputSpectrum.length, 96);
      const barW = w / barCount;
      const gap = 1;

      for (let i = 0; i < barCount; i++) {
        const inVal = isActive ? inputSpectrum[i] / 255 : 0;
        const outVal = isActive ? outputSpectrum[i] / 255 : 0;
        const x = i * barW;

        // Input ghost bars
        const inH = inVal * h * 0.35;
        ctx.fillStyle = 'rgba(124, 108, 255, 0.15)';
        ctx.fillRect(x + gap, h - inH, barW - gap * 2, inH);

        // Output bars with gradient
        const outH = outVal * h * 0.9;
        const grad = ctx.createLinearGradient(0, h, 0, h - outH);
        grad.addColorStop(0, '#7c6cff');
        grad.addColorStop(0.5, '#c084fc');
        grad.addColorStop(1, '#22d3ee');
        ctx.fillStyle = grad;
        ctx.fillRect(x + gap, h - outH, barW - gap * 2, outH);

        // Peak cap
        if (outVal > 0.05) {
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.fillRect(x + gap, h - outH - 2, barW - gap * 2, 2);
        }
      }

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [inputSpectrum, outputSpectrum, isActive]);

  return (
    <div className="relative rounded-2xl overflow-hidden glass-card-premium">
      <div className="absolute inset-0 bg-gradient-to-t from-studio-accent/5 to-transparent pointer-events-none" />
      <canvas
        ref={canvasRef}
        width={800}
        height={120}
        className="w-full h-[120px] block"
      />
      <div className="absolute bottom-2 left-3 flex gap-3 text-[10px] font-mono uppercase tracking-widest">
        <span className="text-studio-accent/70">● Input</span>
        <span className="text-studio-cyan/70">● Processed</span>
      </div>
    </div>
  );
}
