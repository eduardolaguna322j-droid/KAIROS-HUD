import { Check, Copy, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { NoteItem } from '../types/hud';

interface NotesPanelProps {
  notes: NoteItem[];
  onAddNote: (content: string) => void;
  onTogglePin: (id: string) => void;
  onDeleteNote: (id: string) => void;
}

function formatRelative(ts: number): string {
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return 'Ahora';
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Hace ${diffHours} h`;
  return new Date(ts).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

export function NotesPanel({ notes, onAddNote, onTogglePin, onDeleteNote }: NotesPanelProps) {
  const [draft, setDraft] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'pinned'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visibleNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...notes]
      .filter((note) => (filter === 'pinned' ? note.pinned : true))
      .filter((note) => (!q ? true : note.content.toLowerCase().includes(q)))
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.createdAt - a.createdAt;
      });
  }, [notes, query, filter]);

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) return;
    onAddNote(cleaned);
    setDraft('');
  };

  const handleCopy = async (note: NoteItem) => {
    try {
      await navigator.clipboard.writeText(note.content);
      setCopiedId(note.id);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === note.id ? null : curr));
      }, 1600);
    } catch {
      // Clipboard unavailable in restricted WebView context
    }
  };

  const pinnedCount = notes.filter((n) => n.pinned).length;

  return (
    <section
      aria-label="Notas instantáneas"
      className="hud-panel rounded-2xl p-5 flex flex-col gap-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-[17px] font-semibold tracking-tight text-[var(--text-primary)]">
            Notas instantáneas
          </h2>
          <p className="text-xs text-[var(--text-muted)] tabular-nums mt-0.5">
            {notes.length} guardadas · {pinnedCount} fijadas
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar nota"
              aria-label="Buscar notas"
              className="hud-focus-ring w-full min-h-[36px] rounded-lg border border-[var(--border-subtle)] bg-[#0D1014] pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          <div
            role="group"
            aria-label="Filtrar notas"
            className="flex items-center gap-1 rounded-lg bg-[#0D1014] p-1 border border-[var(--border-subtle)] shrink-0"
          >
            <button
              type="button"
              onClick={() => setFilter('all')}
              aria-pressed={filter === 'all'}
              className={`hud-focus-ring whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium min-h-[28px] transition-colors ${
                filter === 'all'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Todas
            </button>
            <button
              type="button"
              onClick={() => setFilter('pinned')}
              aria-pressed={filter === 'pinned'}
              className={`hud-focus-ring whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium min-h-[28px] transition-colors ${
                filter === 'pinned'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Fijadas
            </button>
          </div>
        </div>
      </div>

      <form onSubmit={handleAdd} className="flex items-center gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Captura rápida… pulsa Enter para guardar"
          aria-label="Nueva nota instantánea"
          className="hud-focus-ring flex-1 min-w-0 min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[#0D1014] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-border)] transition-colors"
        />
        <button
          type="submit"
          className="hud-focus-ring min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] text-sm font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] whitespace-nowrap shrink-0 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Guardar</span>
        </button>
      </form>

      {visibleNotes.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-sm text-[var(--text-secondary)]">
            {notes.length === 0
              ? 'Todavía no hay notas guardadas.'
              : 'No hay notas que coincidan con el filtro.'}
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Añade una arriba o ejecuta <span className="font-mono-tabular text-[var(--accent-text)]">/nota</span> en la consola.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-0 border-t border-[var(--border-subtle)]">
          {visibleNotes.map((note) => {
            const isCopied = copiedId === note.id;
            return (
              <div
                key={note.id}
                className="hud-enter flex flex-col justify-between gap-2.5 border-b border-[var(--border-subtle)] py-3.5"
              >
                <p className="text-[13px] leading-relaxed text-[var(--text-primary)] break-words">
                  {note.content}
                </p>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                    {formatRelative(note.createdAt)}
                    {note.pinned ? ' · Fijada' : ''}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onTogglePin(note.id)}
                      aria-label={note.pinned ? 'Desfijar nota' : 'Fijar nota'}
                      aria-pressed={note.pinned}
                      className={`hud-focus-ring min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg transition-colors ${
                        note.pinned
                          ? 'text-[var(--accent-text)] bg-[var(--accent-soft)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-white/[0.04]'
                      }`}
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCopy(note)}
                      aria-label="Copiar nota"
                      className={`hud-focus-ring min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg transition-colors ${
                        isCopied
                          ? 'text-emerald-400'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-white/[0.04]'
                      }`}
                    >
                      {isCopied ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteNote(note.id)}
                      aria-label="Eliminar nota"
                      className="hud-focus-ring min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-rose-400 hover:bg-white/[0.04] transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
