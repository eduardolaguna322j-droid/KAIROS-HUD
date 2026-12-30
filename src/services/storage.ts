import { AccentTheme, ConsoleEntry, NoteItem } from '../types/hud';

const KEYS = {
  accent: 'kairos_hud_accent',
  notes: 'kairos_hud_notes',
  history: 'kairos_hud_history',
  sessions: 'kairos_hud_sessions',
  audioVolume: 'kairos_hud_audio_volume',
} as const;

interface SessionsRecord {
  dateKey: string;
  count: number;
}

function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted WebViews
  }
}

export const INITIAL_NOTES: NoteItem[] = [
  {
    id: 'seed-1',
    content: 'Revisar entregables del sprint y priorizar la vista móvil del WebView.',
    createdAt: Date.now() - 1000 * 60 * 48,
    pinned: true,
  },
  {
    id: 'seed-2',
    content: 'Conectar /estado con endpoint real cuando esté disponible la API personal.',
    createdAt: Date.now() - 1000 * 60 * 14,
    pinned: false,
  },
];

export const INITIAL_HISTORY: ConsoleEntry[] = [
  {
    id: 'boot-1',
    timestamp: Date.now(),
    command: '/estado',
    title: 'Sesión lista',
    body: [
      'Todos los módulos locales están activos: consola, notas, temporizador y audio en Canvas.',
      'Escribe /ayuda para ver los comandos disponibles o pulsa Ctrl+K para enfocar la barra.',
    ],
    tone: 'info',
    source: 'system',
  },
];

export const hudStorage = {
  loadAccent(): AccentTheme {
    const stored = safeRead<string>(KEYS.accent, 'cyan');
    if (stored === 'cyan' || stored === 'amber' || stored === 'violet') {
      return stored;
    }
    return 'cyan';
  },
  saveAccent(accent: AccentTheme): void {
    safeWrite(KEYS.accent, accent);
  },

  loadNotes(): NoteItem[] {
    try {
      const raw = window.localStorage.getItem(KEYS.notes);
      if (raw === null) return INITIAL_NOTES;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : INITIAL_NOTES;
    } catch {
      return INITIAL_NOTES;
    }
  },
  saveNotes(notes: NoteItem[]): void {
    safeWrite(KEYS.notes, notes);
  },

  loadHistory(): ConsoleEntry[] {
    try {
      const raw = window.localStorage.getItem(KEYS.history);
      if (raw === null) return INITIAL_HISTORY;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(-50) : INITIAL_HISTORY;
    } catch {
      return INITIAL_HISTORY;
    }
  },
  saveHistory(history: ConsoleEntry[]): void {
    safeWrite(KEYS.history, history.slice(-50));
  },

  loadSessionsToday(): number {
    const rec = safeRead<SessionsRecord>(KEYS.sessions, { dateKey: getTodayKey(), count: 0 });
    return rec.dateKey === getTodayKey() ? rec.count : 0;
  },
  saveSessionsToday(count: number): void {
    safeWrite<SessionsRecord>(KEYS.sessions, { dateKey: getTodayKey(), count });
  },

  loadVolume(): number {
    const val = safeRead<number>(KEYS.audioVolume, 0.55);
    return Number.isFinite(val) ? Math.min(1, Math.max(0, val)) : 0.55;
  },
  saveVolume(volume: number): void {
    safeWrite(KEYS.audioVolume, Math.min(1, Math.max(0, volume)));
  },
};
