import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { AUDIO_TRACKS, AudioTrack, VisualizerMode } from '../types/hud';
import { CanvasEqualizer } from './CanvasEqualizer';

interface AudioPlayerProps {
  track: AudioTrack;
  playing: boolean;
  volume: number;
  voiceActive: boolean;
  visualizerMode: VisualizerMode;
  accentHex: string;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onSelectTrack: (track: AudioTrack) => void;
  onVolumeChange: (volume: number) => void;
  onVisualizerModeChange: (mode: VisualizerMode) => void;
}

export function AudioPlayer({
  track,
  playing,
  volume,
  voiceActive,
  visualizerMode,
  accentHex,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onSelectTrack,
  onVolumeChange,
  onVisualizerModeChange,
}: AudioPlayerProps) {
  const muted = volume <= 0.01;

  return (
    <section
      aria-label="Reproductor de audio visual"
      className="hud-panel rounded-2xl p-5 flex flex-col gap-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-[17px] font-semibold tracking-tight text-[var(--text-primary)]">
            Audio visual
          </h2>
          <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">
            {track.title} · {track.profile}
          </p>
        </div>

        <div
          role="group"
          aria-label="Modo del ecualizador"
          className="flex items-center gap-1 rounded-lg bg-[#0D1014] p-1 border border-[var(--border-subtle)] shrink-0"
        >
          <button
            type="button"
            onClick={() => onVisualizerModeChange('bars')}
            aria-pressed={visualizerMode === 'bars'}
            className={`hud-focus-ring whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors min-h-[30px] ${
              visualizerMode === 'bars'
                ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Barras
          </button>
          <button
            type="button"
            onClick={() => onVisualizerModeChange('wave')}
            aria-pressed={visualizerMode === 'wave'}
            className={`hud-focus-ring whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors min-h-[30px] ${
              visualizerMode === 'wave'
                ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Onda
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[#0D1014] px-3 pt-2.5 pb-1.5">
        <CanvasEqualizer
          playing={playing}
          voiceActive={voiceActive}
          mode={visualizerMode}
          accentHex={accentHex}
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onPrevTrack}
            aria-label="Pista anterior"
            className="hud-focus-ring min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[#0D1014] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={playing ? 'Pausar audio ambiental' : 'Reproducir audio ambiental'}
            className="hud-focus-ring min-h-[40px] px-4 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: playing ? 'var(--accent)' : 'var(--bg-surface-elevated)',
              color: playing ? 'var(--accent-ink)' : 'var(--text-primary)',
              border: playing ? '1px solid transparent' : '1px solid var(--border-strong)',
            }}
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{playing ? 'Pausar' : 'Sonar'}</span>
          </button>

          <button
            type="button"
            onClick={onNextTrack}
            aria-label="Siguiente pista"
            className="hud-focus-ring min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[#0D1014] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 flex-1 max-w-[160px] min-w-[96px]">
          <button
            type="button"
            onClick={() => onVolumeChange(muted ? 0.55 : 0)}
            aria-label={muted ? 'Activar volumen' : 'Silenciar volumen'}
            className="hud-focus-ring text-[var(--text-secondary)] hover:text-[var(--text-primary)] min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            aria-label="Volumen de audio"
            className="hud-slider w-full"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5 border-t border-[var(--border-subtle)] pt-3">
        {AUDIO_TRACKS.map((item) => {
          const active = item.id === track.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTrack(item)}
              className={`hud-focus-ring rounded-lg px-2 py-2 text-left transition-colors min-h-[44px] ${
                active
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'text-[var(--text-secondary)] hover:bg-white/[0.03] hover:text-[var(--text-primary)]'
              }`}
            >
              <div className="text-[12px] font-medium truncate">{item.title.split(' ')[0]}</div>
              <div className="text-[11px] text-[var(--text-muted)] truncate">{item.profile}</div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
