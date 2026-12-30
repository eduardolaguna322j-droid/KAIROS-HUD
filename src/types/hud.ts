export type AccentTheme = 'cyan' | 'amber' | 'violet';

export interface AccentOption {
  id: AccentTheme;
  label: string;
  hex: string;
  description: string;
}

export const ACCENT_OPTIONS: AccentOption[] = [
  { id: 'cyan', label: 'Cian', hex: '#38BDF8', description: 'Instrumento frío de precisión' },
  { id: 'amber', label: 'Ámbar', hex: '#F59E0B', description: 'Luz cálida de cabina nocturna' },
  { id: 'violet', label: 'Violeta', hex: '#A78BFA', description: 'Enfoque sereno crepuscular' },
];

export type TimerMode = 'focus' | 'shortBreak' | 'longBreak';

export interface TimerPreset {
  id: TimerMode;
  label: string;
  minutes: number;
}

export const TIMER_PRESETS: TimerPreset[] = [
  { id: 'focus', label: 'Enfoque', minutes: 25 },
  { id: 'shortBreak', label: 'Pausa', minutes: 5 },
  { id: 'longBreak', label: 'Largo', minutes: 15 },
];

export interface NoteItem {
  id: string;
  content: string;
  createdAt: number;
  pinned: boolean;
}

export type ConsoleTone = 'info' | 'success' | 'warning' | 'error';

export interface ConsoleEntry {
  id: string;
  timestamp: number;
  command: string;
  title: string;
  body: string[];
  tone: ConsoleTone;
  source: 'text' | 'voice' | 'quick' | 'system';
}

export type AudioTrackId = 'rain' | 'brown' | 'alpha';

export type VisualizerMode = 'bars' | 'wave';

export interface AudioTrack {
  id: AudioTrackId;
  title: string;
  subtitle: string;
  profile: string;
}

export const AUDIO_TRACKS: AudioTrack[] = [
  {
    id: 'rain',
    title: 'Lluvia filtrada',
    subtitle: 'Ruido rosa con caída suave',
    profile: 'Ambiente',
  },
  {
    id: 'brown',
    title: 'Ruido marrón',
    subtitle: 'Bajas frecuencias para foco continuo',
    profile: 'Profundo',
  },
  {
    id: 'alpha',
    title: 'Pulso armónico',
    subtitle: 'Acorde drone en 110 Hz y quinta justa',
    profile: 'Tonal',
  },
];

export type MobileView = 'console' | 'focus' | 'audio' | 'notes';

export interface HudCommandContext {
  accent: AccentTheme;
  setAccent: (theme: AccentTheme) => void;
  notes: NoteItem[];
  addNote: (content: string) => NoteItem;
  timerMode: TimerMode;
  timerRunning: boolean;
  timerRemainingSec: number;
  sessionsToday: number;
  startTimer: () => void;
  pauseTimer: () => void;
  resetTimer: () => void;
  setTimerDurationMinutes: (minutes: number) => void;
  setTimerMode: (mode: TimerMode) => void;
  audioPlaying: boolean;
  currentTrack: AudioTrack;
  toggleAudio: () => void;
  nextTrack: () => void;
  clearHistory: () => void;
  mockMode: boolean;
  setMockMode: (enabled: boolean) => void;
  resetMockData: () => void;
}

export interface CommandResult {
  title: string;
  body: string[];
  tone: ConsoleTone;
  skipLog?: boolean;
}

export interface HudCommand {
  name: string; // includes leading slash, e.g. "/ayuda"
  aliases?: string[];
  usage: string;
  summary: string;
  suggestions?: string[];
  execute: (args: string, ctx: HudCommandContext) => CommandResult;
}
