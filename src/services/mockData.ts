import { ConsoleEntry, NoteItem } from '../types/hud';

/**
 * Isolated mock / demo data layer.
 * Delete or replace this module when connecting real backend APIs
 * (calendar, tasks, weather, sync storage, or AI endpoints).
 */

const MOCK_MODE_KEY = 'kairos_hud_mock_mode';

export interface MockServiceSnapshot {
  nextEvent: string;
  openTasks: number;
  ambientTempC: number;
  city: string;
}

export function loadMockModeFlag(): boolean {
  try {
    const raw = window.localStorage.getItem(MOCK_MODE_KEY);
    return raw === 'true';
  } catch {
    return false;
  }
}

export function saveMockModeFlag(enabled: boolean): void {
  try {
    window.localStorage.setItem(MOCK_MODE_KEY, String(enabled));
  } catch {
    // Ignore storage errors in restricted WebViews
  }
}

export function getMockServiceSnapshot(): MockServiceSnapshot {
  return {
    nextEvent: 'Revisión de producto · 16:30',
    openTasks: 4,
    ambientTempC: 21,
    city: 'Madrid',
  };
}

export function createMockNotes(): NoteItem[] {
  const now = Date.now();
  return [
    {
      id: 'mock-note-1',
      content: 'Validar márgenes de zona segura en iOS y Android WebView antes de empaquetar con Capacitor.',
      createdAt: now - 1000 * 60 * 18,
      pinned: true,
    },
    {
      id: 'mock-note-2',
      content: 'Preparar demo de 3 minutos mostrando /estado, /nota y el ecualizador en modo onda.',
      createdAt: now - 1000 * 60 * 64,
      pinned: true,
    },
    {
      id: 'mock-note-3',
      content: 'Reemplazar getMockServiceSnapshot() por llamada fetch al endpoint de calendario.',
      createdAt: now - 1000 * 60 * 145,
      pinned: false,
    },
    {
      id: 'mock-note-4',
      content: 'Probar contraste de acento Ámbar en pantallas OLED con brillo bajo.',
      createdAt: now - 1000 * 60 * 60 * 5,
      pinned: false,
    },
  ];
}

export function createMockHistory(): ConsoleEntry[] {
  const now = Date.now();
  const snap = getMockServiceSnapshot();
  return [
    {
      id: 'mock-log-1',
      timestamp: now - 1000 * 60 * 25,
      command: '/ayuda',
      title: 'Comandos disponibles',
      body: [
        'Comandos principales: /ayuda, /estado, /nota <texto>, /tema <cian|ambar|violeta>.',
        'También disponibles: /temporizador, /audio, /demo y /limpiar.',
      ],
      tone: 'info',
      source: 'system',
    },
    {
      id: 'mock-log-2',
      timestamp: now - 1000 * 60 * 12,
      command: '/nota Preparar demo de 3 minutos mostrando /estado, /nota y el ecualizador en modo onda.',
      title: 'Nota guardada (demo)',
      body: ['Se añadió una nota de ejemplo al espacio de datos simulados.'],
      tone: 'success',
      source: 'text',
    },
    {
      id: 'mock-log-3',
      timestamp: now - 1000 * 60 * 3,
      command: '/estado',
      title: 'Resumen simulado',
      body: [
        `Próximo evento: ${snap.nextEvent}`,
        `Tareas abiertas: ${snap.openTasks} · Clima demo: ${snap.ambientTempC} °C en ${snap.city}`,
        'Estos datos provienen de src/services/mockData.ts y no alteran tus registros locales.',
      ],
      tone: 'info',
      source: 'quick',
    },
  ];
}

export const MOCK_SESSIONS_TODAY = 3;
