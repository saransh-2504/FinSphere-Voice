'use client';

import { useEffect, useRef } from 'react';

interface WaveformProps {
  analyserLevel: number; // 0..1 - derived from real mic data by the parent
  isActive: boolean;
}

/**
 * Lightweight canvas waveform driven by the same real analyser level used
 * by VoiceOrb (PRD 14.4: no fabricated audio reactivity). Renders a simple
 * bar visualization rather than randomized bars.
 */
export function Waveform({ analyserLevel, isActive }: WaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const historyRef = useRef<number[]>(new Array(32).fill(0));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    historyRef.current.push(isActive ? analyserLevel : 0);
    historyRef.current.shift();

    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);

    const barWidth = width / historyRef.current.length;
    historyRef.current.forEach((value, index) => {
      const barHeight = Math.max(4, value * height);
      ctx.fillStyle = 'rgba(53, 198, 212, 0.8)';
      ctx.fillRect(
        index * barWidth,
        (height - barHeight) / 2,
        barWidth * 0.6,
        barHeight,
      );
    });
  }, [analyserLevel, isActive]);

  return <canvas ref={canvasRef} width={320} height={64} className="w-full max-w-xs" />;
}
