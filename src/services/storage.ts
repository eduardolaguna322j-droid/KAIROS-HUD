import { AccentTheme, ConsoleEntry, NoteItem } from '../types/hud';

export type DataSpace = 'local' | 'mock';

const GLOBAL_KEYS = {
  accent: 'kairos_hud_accent',
  audioVolume: 'kairos_hud_audio_volume',
} as const;

function scopedKey(base: 'notes' | 'history' | 'sessions', space: DataSpace): string {
  return space === 'mock' ? `kairos_hud_mock_${base}` : `kairos_hud_${base}`;
}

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

export function createWelcomeHistory(): ConsoleEntry[] {
  return [
    {
      id: 'boot-local-1',
      timestamp: Date.now(),
      command: '/estado',
      title: 'Sesión local lista',
      body: [
        'Todos los módulos funcionan en almacenamiento local sin datos ficticios.',
        'Usa /ayuda para ver los comandos o /demo activar para explorar datos simulados.',
      ],
      tone: 'info',
      source: 'system',
    },
  ];
}

export const hudStorage = {
  loadAccent(): AccentTheme {
    const stored = safeRead<string>(GLOBAL_KEYS.accent, 'cyan');
    if (stored === 'cyan' || stored === 'amber' || stored === 'violet') {
      return stored;
    }
    return 'cyan';
  },
  saveAccent(accent: AccentTheme): void {
    safeWrite(GLOBAL_KEYS.accent, accent);
  },

  loadNotes(space: DataSpace = 'local'): NoteItem[] | null {
    try {
      const raw = window.localStorage.getItem(scopedKey('notes', space));
      if (raw === null) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  },
  saveNotes(notes: NoteItem[], space: DataSpace = 'local'): void {
    safeWrite(scopedKey('notes', space), notes);
  },

  loadHistory(space: DataSpace = 'local'): ConsoleEntry[] | null {
    try {
      const raw = window.localStorage.getItem(scopedKey('history', space));
      if (raw === null) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(-50) : null;
    } catch {
      return null;
    }
  },
  saveHistory(history: ConsoleEntry[], space: DataSpace = 'local'): void {
    safeWrite(scopedKey('history', space), history.slice(-50));
  },

  loadSessionsToday(space: DataSpace = 'local'): number | null {
    try {
      const raw = window.localStorage.getItem(scopedKey('sessions', space));
      if (raw === null) return null;
      const rec = JSON.parse(raw) as SessionsRecord;
      return rec.dateKey === getTodayKey() ? rec.count : 0;
    } catch {
      return null;
    }
  },
  saveSessionsToday(count: number, space: DataSpace = 'local'): void {
    safeWrite<SessionsRecord>(scopedKey('sessions', space), { dateKey: getTodayKey(), count });
  },

  loadVolume(): number {
    const val = safeRead<number>(GLOBAL_KEYS.audioVolume, 0.55);
    return Number.isFinite(val) ? Math.min(1, Math.max(0, val)) : 0.55;
  },
  saveVolume(volume: number): void {
    safeWrite(GLOBAL_KEYS.audioVolume, Math.min(1, Math.max(0, volume)));
  },
};
