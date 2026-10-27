import React, { useEffect, useRef, useState } from 'react';
import { globalAudioEngine } from './AudioEngine';
import { BarChart3, Activity, Disc3 } from 'lucide-react';

interface VisualizerProps {
  isPlaying: boolean;
  colorScheme?: 'neon' | 'cyber' | 'emerald' | 'gold';
}

export const Visualizer: React.FC<VisualizerProps> = ({ isPlaying }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'bars' | 'wave' | 'circle'>('bars');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    const bufferLength = 64;
    const dataArray = new Uint8Array(bufferLength);

    const render = () => {
      animId = requestAnimationFrame(render);

      // Handle DPI
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      if (isPlaying) {
        globalAudioEngine.getFrequencyData(dataArray);
      } else {
        // Idle gentle breathing wave
        for (let i = 0; i < bufferLength; i++) {
          dataArray[i] = Math.max(0, Math.sin(Date.now() / 800 + i * 0.15) * 20 + 8);
        }
      }

      if (mode === 'bars') {
        const barWidth = (width / bufferLength) * 1.5;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          const barHeight = (dataArray[i] / 255) * (height * 0.85);

          const gradient = ctx.createLinearGradient(0, height, 0, height - barHeight);
          gradient.addColorStop(0, 'rgba(139, 92, 246, 0.4)'); // Purple
          gradient.addColorStop(0.6, 'rgba(6, 182, 212, 0.8)'); // Cyan
          gradient.addColorStop(1, 'rgba(236, 72, 153, 0.95)'); // Pink neon tip

          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.roundRect(x, height - barHeight, barWidth - 2, barHeight, [3, 3, 0, 0]);
          ctx.fill();

          // Peak dot
          if (barHeight > 6) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x, height - barHeight - 3, barWidth - 2, 2);
          }

          x += barWidth;
        }
      } else if (mode === 'wave') {
        ctx.beginPath();
        ctx.lineWidth = 2.5;
        const grad = ctx.createLinearGradient(0, 0, width, 0);
        grad.addColorStop(0, '#8b5cf6');
        grad.addColorStop(0.5, '#06b6d4');
        grad.addColorStop(1, '#ec4899');
        ctx.strokeStyle = grad;
        ctx.shadowColor = '#06b6d4';
        ctx.shadowBlur = 12;

        const sliceWidth = width / bufferLength;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          const v = dataArray[i] / 128.0;
          const y = (v * height) / 2.5;

          if (i === 0) {
            ctx.moveTo(x, height / 2 - y / 2);
          } else {
            ctx.lineTo(x, height / 2 - y / 2);
          }
          x += sliceWidth;
        }

        ctx.stroke();
        ctx.shadowBlur = 0;
      } else if (mode === 'circle') {
        const centerX = width / 2;
        const centerY = height / 2;
        const baseRadius = Math.min(width, height) * 0.28;

        ctx.save();
        ctx.translate(centerX, centerY);

        const angleStep = (Math.PI * 2) / bufferLength;
        for (let i = 0; i < bufferLength; i++) {
          const amp = (dataArray[i] / 255) * 45;
          const rad = baseRadius + amp;
          const angle = i * angleStep;

          const x1 = Math.cos(angle) * baseRadius;
          const y1 = Math.sin(angle) * baseRadius;
          const x2 = Math.cos(angle) * rad;
          const y2 = Math.sin(angle) * rad;

          ctx.strokeStyle = `hsl(${(i * 360) / bufferLength}, 90%, 65%)`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }

        ctx.restore();
      }
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [isPlaying, mode]);

  return (
    <div className="relative group flex items-center justify-center bg-black/30 backdrop-blur-md rounded-xl p-2 border border-white/5 overflow-hidden h-24">
      <canvas
        ref={canvasRef}
        width={360}
        height={90}
        className="w-full h-full cursor-pointer"
        onClick={() => {
          setMode((prev) => (prev === 'bars' ? 'wave' : prev === 'wave' ? 'circle' : 'bars'));
        }}
      />
      <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-black/60 px-2 py-0.5 rounded-full text-xs text-zinc-300">
        <button
          onClick={() => setMode('bars')}
          className={`p-1 rounded ${mode === 'bars' ? 'text-cyan-400 bg-white/10' : 'hover:text-white'}`}
          title="Spectrum Bars"
        >
          <BarChart3 size={13} />
        </button>
        <button
          onClick={() => setMode('wave')}
          className={`p-1 rounded ${mode === 'wave' ? 'text-cyan-400 bg-white/10' : 'hover:text-white'}`}
          title="Waveform"
        >
          <Activity size={13} />
        </button>
        <button
          onClick={() => setMode('circle')}
          className={`p-1 rounded ${mode === 'circle' ? 'text-cyan-400 bg-white/10' : 'hover:text-white'}`}
          title="Circular Spectrum"
        >
          <Disc3 size={13} />
        </button>
      </div>
    </div>
  );
};
