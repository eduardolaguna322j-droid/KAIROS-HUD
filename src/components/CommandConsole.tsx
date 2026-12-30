import {
  AlertTriangle,
  CheckCircle2,
  CornerDownLeft,
  Info,
  Mic,
  MicOff,
  Trash2,
  XCircle,
} from 'lucide-react';
import { FormEvent, KeyboardEvent, RefObject, useEffect, useMemo, useRef, useState } from 'react';
import { AutocompleteSuggestion, getAutocompleteSuggestions } from '../services/commandRegistry';
import { ConsoleEntry, ConsoleTone } from '../types/hud';

interface CommandConsoleProps {
  entries: ConsoleEntry[];
  inputRef: RefObject<HTMLInputElement | null>;
  voiceActive: boolean;
  voiceMode: 'live' | 'simulated' | null;
  voicePreview: string;
  onExecute: (command: string, source: 'text' | 'voice' | 'quick') => void;
  onToggleVoice: () => void;
  onClearHistory: () => void;
}

const QUICK_COMMANDS: { label: string; command: string }[] = [
  { label: 'Ayuda', command: '/ayuda' },
  { label: 'Estado', command: '/estado' },
  { label: 'Nueva nota', command: '/nota ' },
  { label: 'Cambiar tema', command: '/tema' },
];

const TONE_META: Record<ConsoleTone, { label: string; icon: typeof Info; colorClass: string }> = {
  info: { label: 'Info', icon: Info, colorClass: 'text-[var(--accent-text)]' },
  success: { label: 'Listo', icon: CheckCircle2, colorClass: 'text-emerald-400' },
  warning: { label: 'Aviso', icon: AlertTriangle, colorClass: 'text-amber-400' },
  error: { label: 'Error', icon: XCircle, colorClass: 'text-rose-400' },
};

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function CommandConsole({
  entries,
  inputRef,
  voiceActive,
  voiceMode,
  voicePreview,
  onExecute,
  onToggleVoice,
  onClearHistory,
}: CommandConsoleProps) {
  const [input, setInput] = useState('');
  const [selectedSuggestion, setSelectedSuggestion] = useState(0);
  const [suggestionsDismissed, setSuggestionsDismissed] = useState(false);
  const [historyCursor, setHistoryCursor] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const logEndRef = useRef<HTMLDivElement | null>(null);

  const commandHistory = useMemo(() => {
    const unique: string[] = [];
    for (let i = entries.length - 1; i >= 0; i--) {
      const cmd = entries[i].command.trim();
      if (cmd && unique[unique.length - 1] !== cmd) {
        unique.push(cmd);
      }
    }
    return unique;
  }, [entries]);

  const suggestions: AutocompleteSuggestion[] = useMemo(() => {
    if (suggestionsDismissed) return [];
    return getAutocompleteSuggestions(input);
  }, [input, suggestionsDismissed]);

  useEffect(() => {
    setSelectedSuggestion(0);
  }, [suggestions.length, input]);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [entries.length]);

  useEffect(() => {
    if (voiceActive && voicePreview) {
      setInput(voicePreview);
      setSuggestionsDismissed(true);
    }
  }, [voiceActive, voicePreview]);

  const flashFeedback = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((curr) => (curr === msg ? null : curr));
    }, 1800);
  };

  const handleSubmit = (e?: FormEvent) => {
    e?.preventDefault();
    const value = input.trim();
    if (!value) {
      flashFeedback('Escribe un comando o usa voz');
      return;
    }
    onExecute(value, 'text');
    setInput('');
    setHistoryCursor(null);
    setSuggestionsDismissed(false);
    flashFeedback('Comando ejecutado');
  };

  const applySuggestion = (sug: AutocompleteSuggestion) => {
    setInput(sug.value);
    setSuggestionsDismissed(true);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (suggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedSuggestion((prev) => (prev + 1) % suggestions.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedSuggestion((prev) => (prev - 1 + suggestions.length) % suggestions.length);
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        applySuggestion(suggestions[selectedSuggestion]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setSuggestionsDismissed(true);
        return;
      }
    } else if (commandHistory.length > 0) {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        const nextIdx =
          historyCursor === null ? 0 : Math.min(commandHistory.length - 1, historyCursor + 1);
        setHistoryCursor(nextIdx);
        setInput(commandHistory[nextIdx]);
        setSuggestionsDismissed(true);
        return;
      }
      if (e.key === 'ArrowDown' && historyCursor !== null) {
        e.preventDefault();
        if (historyCursor <= 0) {
          setHistoryCursor(null);
          setInput('');
        } else {
          const nextIdx = historyCursor - 1;
          setHistoryCursor(nextIdx);
          setInput(commandHistory[nextIdx]);
        }
        return;
      }
    }

    if (e.key === 'Escape') {
      setInput('');
      setSuggestionsDismissed(true);
      setHistoryCursor(null);
    }
  };

  const handleQuickAction = (cmd: string) => {
    if (cmd.endsWith(' ')) {
      setInput(cmd);
      setSuggestionsDismissed(true);
      inputRef.current?.focus();
      flashFeedback('Escribe tu nota y pulsa Enter');
      return;
    }
    onExecute(cmd, 'quick');
    flashFeedback(`Ejecutado ${cmd}`);
  };

  return (
    <section
      aria-label="Consola de comandos"
      className="hud-panel rounded-2xl flex flex-col h-full min-h-[430px] lg:min-h-[520px] overflow-hidden"
    >
      {/* Header row */}
      <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3.5 border-b border-[var(--border-subtle)]">
        <div className="min-w-0">
          <h1 className="font-display text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Consola de comandos
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5 truncate">
            Usa / para autocompletar o escribe texto libre para guardar una nota rápida
          </p>
        </div>

        <button
          type="button"
          onClick={onClearHistory}
          aria-label="Limpiar historial de consola"
          className="hud-focus-ring whitespace-nowrap shrink-0 min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[#0D1014] px-3 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Limpiar</span>
        </button>
      </div>

      {/* Quick command strip */}
      <div className="flex items-center gap-2 overflow-x-auto px-5 py-3 border-b border-[var(--border-subtle)] hud-scroll">
        {QUICK_COMMANDS.map((item) => (
          <button
            key={item.command}
            type="button"
            onClick={() => handleQuickAction(item.command)}
            className="hud-focus-ring whitespace-nowrap shrink-0 min-h-[36px] rounded-lg border border-[var(--border-subtle)] bg-[#0D1014] px-3 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] transition-colors"
          >
            {item.label}
          </button>
        ))}

        <div className="ml-auto hidden sm:flex items-center text-[11px] text-[var(--text-muted)] whitespace-nowrap shrink-0 pl-2">
          <span>Atajo</span>
          <kbd className="ml-1.5 font-mono-tabular rounded border border-[var(--border-subtle)] bg-[#0D1014] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">
            Ctrl+K
          </kbd>
        </div>
      </div>

      {/* History output area */}
      <div
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        className="flex-1 overflow-y-auto px-5 py-4 space-y-4 hud-scroll max-h-[380px] lg:max-h-none"
      >
        {entries.length === 0 ? (
          <div className="flex h-full min-h-[180px] flex-col items-center justify-center text-center px-4">
            <p className="text-sm font-medium text-[var(--text-secondary)]">
              Historial vacío
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-1 max-w-xs">
              Ejecuta un comando rápido o escribe <span className="font-mono-tabular text-[var(--accent-text)]">/ayuda</span> para comenzar.
            </p>
          </div>
        ) : (
          entries.map((entry) => {
            const tone = TONE_META[entry.tone];
            const ToneIcon = tone.icon;
            return (
              <article
                key={entry.id}
                className="hud-enter border-b border-[var(--border-subtle)] pb-3.5 last:border-b-0 last:pb-0"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono-tabular text-[var(--accent-text)] truncate">
                      {entry.command}
                    </span>
                    <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                    <span className="text-[var(--text-muted)] whitespace-nowrap shrink-0">
                      {entry.source === 'voice'
                        ? 'Voz'
                        : entry.source === 'quick'
                          ? 'Rápido'
                          : entry.source === 'system'
                            ? 'Inicio'
                            : 'Teclado'}
                    </span>
                  </div>
                  <time className="font-mono-tabular text-[11px] text-[var(--text-muted)] shrink-0">
                    {formatTime(entry.timestamp)}
                  </time>
                </div>

                <div className="mt-2 flex items-start gap-2">
                  <ToneIcon className={`h-4 w-4 shrink-0 mt-0.5 ${tone.colorClass}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                        {entry.title}
                      </span>
                      <span className={`text-[11px] ${tone.colorClass}`}>{tone.label}</span>
                    </div>
                    {entry.body.length > 0 && (
                      <ul className="mt-1 space-y-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                        {entry.body.map((line, idx) => (
                          <li key={idx} className="break-words">
                            {line}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
        <div ref={logEndRef} />
      </div>

      {/* Input & autocomplete dock */}
      <div className="relative border-t border-[var(--border-subtle)] bg-[#0D1014] px-4 py-3.5">
        {suggestions.length > 0 && (
          <ul
            role="listbox"
            aria-label="Sugerencias de autocompletado"
            className="absolute bottom-full left-4 right-4 mb-2 rounded-xl border border-[var(--border-strong)] bg-[#141820] p-1.5 shadow-xl z-20 max-h-[220px] overflow-y-auto hud-scroll"
          >
            {suggestions.map((sug, idx) => {
              const active = idx === selectedSuggestion;
              return (
                <li key={sug.label} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      applySuggestion(sug);
                    }}
                    className={`w-full rounded-lg px-3 py-2 text-left transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-4 ${
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'text-[var(--text-primary)] hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className="font-mono-tabular text-xs font-medium whitespace-nowrap">
                      {sug.label}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)] truncate">
                      {sug.summary}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleVoice}
            aria-pressed={voiceActive}
            aria-label={voiceActive ? 'Detener captura de voz' : 'Activar comando por voz'}
            className="hud-focus-ring min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border transition-colors shrink-0"
            style={{
              backgroundColor: voiceActive ? 'var(--accent-soft)' : '#111419',
              borderColor: voiceActive ? 'var(--accent-border)' : 'var(--border-subtle)',
              color: voiceActive ? 'var(--accent-text)' : 'var(--text-secondary)',
            }}
          >
            {voiceActive ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>

          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setSuggestionsDismissed(false);
              setHistoryCursor(null);
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              voiceActive
                ? voiceMode === 'live'
                  ? 'Escuchando voz…'
                  : 'Simulando entrada de voz…'
                : 'Escribe /ayuda, /estado, /nota o /tema…'
            }
            autoComplete="off"
            spellCheck={false}
            aria-label="Entrada de comandos"
            className="hud-focus-ring flex-1 min-w-0 min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[#111419] px-3.5 text-sm font-mono-tabular text-[var(--text-primary)] placeholder:font-sans placeholder:text-[var(--text-muted)] focus:border-[var(--accent-border)] transition-colors"
          />

          <button
            type="submit"
            aria-label="Ejecutar comando"
            className="hud-focus-ring min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-ink)',
            }}
          >
            <span className="hidden sm:inline">Ejecutar</span>
            <CornerDownLeft className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-2 flex items-center justify-between gap-2 px-1 text-[11px] text-[var(--text-muted)] min-h-[16px]">
          <span className="truncate">
            {voiceActive
              ? voiceMode === 'live'
                ? 'Reconocimiento de voz activo en español'
                : 'Modo voz simulada · sin micrófono nativo requerido'
              : feedback ?? 'Tab autocompleta · ↑↓ recorre el historial'}
          </span>
          <span className="font-mono-tabular shrink-0">{entries.length} registros</span>
        </div>
      </div>
    </section>
  );
}
