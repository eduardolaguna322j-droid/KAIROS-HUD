import { useEffect, useRef } from 'react';
import { audioEngine } from '../services/audioEngine';
import { VisualizerMode } from '../types/hud';

interface CanvasEqualizerProps {
  playing: boolean;
  voiceActive: boolean;
  mode: VisualizerMode;
  accentHex: string;
}

const BAR_COUNT = 32;

export function CanvasEqualizer({ playing, voiceActive, mode, accentHex }: CanvasEqualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const barsRef = useRef<Float32Array>(new Float32Array(BAR_COUNT));
  const peaksRef = useRef<Float32Array>(new Float32Array(BAR_COUNT));
  const freqRef = useRef<Uint8Array<ArrayBuffer>>(new Uint8Array(new ArrayBuffer(64)));
  const timeRef = useRef<Uint8Array<ArrayBuffer>>(new Uint8Array(new ArrayBuffer(128)));
  const propsRef = useRef({ playing, voiceActive, mode, accentHex });

  propsRef.current = { playing, voiceActive, mode, accentHex };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let frameId = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const draw = (now: number) => {
      const t = now * 0.001;
      const { playing: isPlaying, voiceActive: isVoice, mode: vizMode, accentHex: accent } =
        propsRef.current;

      ctx.clearRect(0, 0, width, height);

      // Subtle horizontal reference rule
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.055)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, height * 0.5);
      ctx.lineTo(width, height * 0.5);
      ctx.stroke();

      const bars = barsRef.current;
      const peaks = peaksRef.current;
      const hasLiveFreq = isPlaying && audioEngine.getFrequencyData(freqRef.current);

      if (vizMode === 'bars') {
        const gap = 3;
        const barWidth = Math.max(2, (width - gap * (BAR_COUNT - 1)) / BAR_COUNT);
        const baseline = height - 4;
        const maxBarHeight = Math.max(8, height - 10);

        for (let i = 0; i < BAR_COUNT; i++) {
          let target = 0.07;

          if (isVoice) {
            const center = 1 - Math.abs(i / (BAR_COUNT - 1) - 0.5) * 1.65;
            const wave =
              Math.sin(t * 7.2 + i * 0.55) * 0.5 +
              Math.sin(t * 11.4 - i * 0.35) * 0.3 +
              0.55;
            target = Math.max(0.08, Math.min(0.95, center * wave * 0.92));
          } else if (hasLiveFreq) {
            const freqIndex = Math.min(
              freqRef.current.length - 1,
              Math.floor((i / BAR_COUNT) * freqRef.current.length * 0.72)
            );
            const raw = freqRef.current[freqIndex] / 255;
            const shape = Math.sin(t * 2.1 + i * 0.4) * 0.08;
            target = Math.max(0.08, Math.min(0.96, raw * 1.28 + 0.14 + shape));
          } else if (isPlaying) {
            target =
              0.24 +
              0.38 *
                Math.abs(Math.sin(t * 2.4 + i * 0.42)) *
                (0.65 + 0.35 * Math.cos(t * 1.1 + i * 0.2));
          } else if (!prefersReducedMotion) {
            target = 0.06 + 0.045 * (0.5 + 0.5 * Math.sin(t * 1.15 + i * 0.26));
          } else {
            target = 0.075;
          }

          const smoothing = target > bars[i] ? 0.28 : 0.12;
          bars[i] += (target - bars[i]) * smoothing;

          if (bars[i] > peaks[i]) {
            peaks[i] = bars[i];
          } else {
            peaks[i] = Math.max(bars[i], peaks[i] - 0.008);
          }

          const bh = Math.max(2, bars[i] * maxBarHeight);
          const x = i * (barWidth + gap);
          const y = baseline - bh;

          const activeAlpha = isPlaying || isVoice ? 0.32 + bars[i] * 0.68 : 0.22;
          ctx.fillStyle = accent;
          ctx.globalAlpha = activeAlpha;

          const r = Math.min(2, barWidth / 2);
          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, bh, [r, r, 1, 1]);
          ctx.fill();

          if (isPlaying || isVoice) {
            const peakY = baseline - Math.max(2, peaks[i] * maxBarHeight) - 3;
            ctx.globalAlpha = 0.85;
            ctx.fillRect(x, Math.max(1, peakY), barWidth, 1.5);
          }
        }
        ctx.globalAlpha = 1;
      } else {
        const hasLiveTime = isPlaying && audioEngine.getTimeDomainData(timeRef.current);
        const samples = 64;
        const midY = height / 2;
        const amp = height * 0.38;

        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const u = i / samples;
          const x = u * width;
          let yOffset = 0;

          if (isVoice) {
            const env = Math.sin(u * Math.PI);
            yOffset =
              env *
              amp *
              0.92 *
              (0.6 * Math.sin(u * 18 + t * 9.5) + 0.4 * Math.sin(u * 29 - t * 6.2));
          } else if (hasLiveTime) {
            const idx = Math.min(timeRef.current.length - 1, Math.floor(u * timeRef.current.length));
            const normalized = (timeRef.current[idx] - 128) / 128;
            const env = 0.25 + 0.75 * Math.sin(u * Math.PI);
            yOffset = normalized * amp * 2.1 * env + Math.sin(u * 10 + t * 2.6) * amp * 0.14 * env;
          } else if (!prefersReducedMotion) {
            const env = Math.sin(u * Math.PI);
            yOffset = env * amp * 0.12 * Math.sin(u * 9 + t * 1.4);
          }

          const y = midY + yOffset;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        ctx.strokeStyle = accent;
        ctx.lineWidth = isPlaying || isVoice ? 2 : 1.5;
        ctx.globalAlpha = isPlaying || isVoice ? 0.92 : 0.35;
        ctx.stroke();

        // Subtle secondary harmonic trace when active
        if (isPlaying || isVoice) {
          ctx.beginPath();
          for (let i = 0; i <= samples; i++) {
            const u = i / samples;
            const x = u * width;
            const env = Math.sin(u * Math.PI);
            const y =
              midY +
              env * amp * 0.34 * Math.cos(u * 14 - t * 3.1) * (isVoice ? 1.2 : 0.8);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.lineWidth = 1;
          ctx.globalAlpha = 0.3;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      if (!prefersReducedMotion) {
        frameId = window.requestAnimationFrame(draw);
      }
    };

    if (prefersReducedMotion) {
      draw(0);
    } else {
      frameId = window.requestAnimationFrame(draw);
    }

    return () => {
      ro.disconnect();
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, []);

  // Re-render one static frame on prop changes when prefers-reduced-motion is active
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);
    ctx.fillStyle = accentHex;
    ctx.globalAlpha = playing || voiceActive ? 0.7 : 0.25;
    const barCount = BAR_COUNT;
    const gap = 3;
    const bw = Math.max(2, (rect.width - gap * (barCount - 1)) / barCount);
    for (let i = 0; i < barCount; i++) {
      const h = playing || voiceActive ? 10 + (Math.sin(i * 0.6) * 0.5 + 0.5) * (rect.height - 20) : 6;
      ctx.fillRect(i * (bw + gap), rect.height - 4 - h, bw, h);
    }
    ctx.globalAlpha = 1;
  }, [playing, voiceActive, accentHex, mode]);

  return (
    <canvas
      ref={canvasRef}
      className="block h-[76px] w-full"
      aria-label={
        voiceActive
          ? 'Ecualizador reactivo a voz activa'
          : playing
            ? 'Ecualizador de audio en reproducción'
            : 'Ecualizador en espera'
      }
    />
  );
}
