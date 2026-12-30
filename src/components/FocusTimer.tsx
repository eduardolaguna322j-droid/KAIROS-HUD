import { Minus, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import { TIMER_PRESETS, TimerMode } from '../types/hud';

interface FocusTimerProps {
  mode: TimerMode;
  remainingSec: number;
  totalSec: number;
  running: boolean;
  sessionsToday: number;
  onSelectMode: (mode: TimerMode) => void;
  onToggleRun: () => void;
  onReset: () => void;
  onAdjustMinutes: (delta: number) => void;
}

function formatClock(sec: number): string {
  const safe = Math.max(0, sec);
  const mm = String(Math.floor(safe / 60)).padStart(2, '0');
  const ss = String(safe % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function FocusTimer({
  mode,
  remainingSec,
  totalSec,
  running,
  sessionsToday,
  onSelectMode,
  onToggleRun,
  onReset,
  onAdjustMinutes,
}: FocusTimerProps) {
  const progress = totalSec > 0 ? Math.min(1, Math.max(0, 1 - remainingSec / totalSec)) : 0;
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <section
      aria-label="Temporizador de enfoque"
      className="hud-panel rounded-2xl p-5 flex flex-col gap-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[17px] font-semibold tracking-tight text-[var(--text-primary)]">
            Enfoque
          </h2>
          <p className="text-xs text-[var(--text-muted)] tabular-nums mt-0.5">
            {sessionsToday} {sessionsToday === 1 ? 'sesión hoy' : 'sesiones hoy'}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Modo de temporizador"
          className="flex items-center gap-1 rounded-lg bg-[#0D1014] p-1 border border-[var(--border-subtle)]"
        >
          {TIMER_PRESETS.map((preset) => {
            const active = preset.id === mode;
            return (
              <button
                key={preset.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onSelectMode(preset.id)}
                className={`hud-focus-ring whitespace-nowrap shrink-0 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 min-h-[32px] ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between gap-5 pt-1">
        <div className="relative h-[132px] w-[132px] shrink-0">
          <svg
            viewBox="0 0 132 132"
            className="h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="66"
              cy="66"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="5"
            />
            <circle
              cx="66"
              cy="66"
              r={radius}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 280ms linear, stroke 220ms ease' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono-tabular text-[28px] font-semibold leading-none text-[var(--text-primary)]">
              {formatClock(remainingSec)}
            </span>
            <span className="mt-1.5 text-[11px] text-[var(--text-muted)]">
              {running ? 'En curso' : 'En espera'}
            </span>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-3 min-w-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleRun}
              className="hud-focus-ring flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition-transform active:scale-[0.98]"
              style={{
                backgroundColor: running ? 'var(--bg-surface-elevated)' : 'var(--accent)',
                color: running ? 'var(--text-primary)' : 'var(--accent-ink)',
                border: running ? '1px solid var(--border-strong)' : '1px solid transparent',
              }}
            >
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>{running ? 'Pausar' : 'Iniciar'}</span>
            </button>

            <button
              type="button"
              onClick={onReset}
              aria-label="Reiniciar temporizador"
              className="hud-focus-ring min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[#0D1014] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
            <span className="text-xs text-[var(--text-muted)] whitespace-nowrap">Ajuste rápido</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onAdjustMinutes(-5)}
                disabled={running}
                aria-label="Restar 5 minutos"
                className="hud-focus-ring min-h-[36px] min-w-[40px] inline-flex items-center justify-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[#0D1014] px-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <Minus className="h-3 w-3" />
                <span className="tabular-nums">5</span>
              </button>
              <button
                type="button"
                onClick={() => onAdjustMinutes(5)}
                disabled={running}
                aria-label="Sumar 5 minutos"
                className="hud-focus-ring min-h-[36px] min-w-[40px] inline-flex items-center justify-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[#0D1014] px-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <Plus className="h-3 w-3" />
                <span className="tabular-nums">5</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
