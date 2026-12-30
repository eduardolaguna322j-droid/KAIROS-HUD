import { AudioLines, Database, RotateCcw, StickyNote, Terminal, Timer } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AudioPlayer } from './components/AudioPlayer';
import { CommandConsole } from './components/CommandConsole';
import { FocusTimer } from './components/FocusTimer';
import { NotesPanel } from './components/NotesPanel';
import { audioEngine } from './services/audioEngine';
import { executeCommand } from './services/commandRegistry';
import {
  MOCK_SESSIONS_TODAY,
  createMockHistory,
  createMockNotes,
  loadMockModeFlag,
  saveMockModeFlag,
} from './services/mockData';
import { DataSpace, createWelcomeHistory, hudStorage } from './services/storage';
import { startVoiceCapture } from './services/voiceService';
import {
  ACCENT_OPTIONS,
  AUDIO_TRACKS,
  AccentTheme,
  AudioTrack,
  ConsoleEntry,
  HudCommandContext,
  MobileView,
  NoteItem,
  TIMER_PRESETS,
  TimerMode,
  VisualizerMode,
} from './types/hud';

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function getPresetSeconds(mode: TimerMode): number {
  const preset = TIMER_PRESETS.find((p) => p.id === mode);
  return (preset?.minutes ?? 25) * 60;
}

function formatHeaderDate(now: Date): string {
  const time = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const date = now
    .toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })
    .replace(/\./g, '');
  return `${time} · ${date}`;
}

function loadSpaceState(space: DataSpace): {
  notes: NoteItem[];
  history: ConsoleEntry[];
  sessionsToday: number;
} {
  if (space === 'mock') {
    const notes = hudStorage.loadNotes('mock') ?? createMockNotes();
    const history = hudStorage.loadHistory('mock') ?? createMockHistory();
    const sessionsToday = hudStorage.loadSessionsToday('mock') ?? MOCK_SESSIONS_TODAY;
    return { notes, history, sessionsToday };
  }
  return {
    notes: hudStorage.loadNotes('local') ?? [],
    history: hudStorage.loadHistory('local') ?? createWelcomeHistory(),
    sessionsToday: hudStorage.loadSessionsToday('local') ?? 0,
  };
}

const MOBILE_TABS: { id: MobileView; label: string; icon: typeof Terminal }[] = [
  { id: 'console', label: 'Consola', icon: Terminal },
  { id: 'focus', label: 'Enfoque', icon: Timer },
  { id: 'audio', label: 'Audio', icon: AudioLines },
  { id: 'notes', label: 'Notas', icon: StickyNote },
];

export default function App() {
  const [mockMode, setMockModeState] = useState<boolean>(() => loadMockModeFlag());
  const dataSpace: DataSpace = mockMode ? 'mock' : 'local';

  const [initialData] = useState(() => loadSpaceState(loadMockModeFlag() ? 'mock' : 'local'));

  const [accent, setAccentState] = useState<AccentTheme>(() => hudStorage.loadAccent());
  const [notes, setNotes] = useState<NoteItem[]>(initialData.notes);
  const [history, setHistory] = useState<ConsoleEntry[]>(initialData.history);
  const [sessionsToday, setSessionsToday] = useState<number>(initialData.sessionsToday);

  const [timerMode, setTimerModeState] = useState<TimerMode>('focus');
  const [timerTotalSec, setTimerTotalSec] = useState<number>(() => getPresetSeconds('focus'));
  const [timerRemainingSec, setTimerRemainingSec] = useState<number>(() => getPresetSeconds('focus'));
  const [timerRunning, setTimerRunning] = useState(false);

  const [trackIndex, setTrackIndex] = useState(0);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [volume, setVolume] = useState<number>(() => hudStorage.loadVolume());
  const [visualizerMode, setVisualizerMode] = useState<VisualizerMode>('bars');

  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceMode, setVoiceMode] = useState<'live' | 'simulated' | null>(null);
  const [voicePreview, setVoicePreview] = useState('');
  const stopVoiceRef = useRef<(() => void) | null>(null);

  const [mobileView, setMobileView] = useState<MobileView>('console');
  const [clockLabel, setClockLabel] = useState<string>(() => formatHeaderDate(new Date()));
  const [toast, setToast] = useState<string | null>(null);

  const consoleInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const skipNextPersistRef = useRef(false);

  const currentTrack: AudioTrack = AUDIO_TRACKS[trackIndex];
  const accentHex = useMemo(
    () => ACCENT_OPTIONS.find((item) => item.id === accent)?.hex ?? '#38BDF8',
    [accent]
  );

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2400);
  }, []);

  // Apply accent token to root element & persist in localStorage
  useEffect(() => {
    document.documentElement.setAttribute('data-accent', accent);
    hudStorage.saveAccent(accent);
  }, [accent]);

  // Persist records under active namespace ('local' vs 'mock') without mixing them
  useEffect(() => {
    if (skipNextPersistRef.current) return;
    hudStorage.saveNotes(notes, dataSpace);
  }, [notes, dataSpace]);

  useEffect(() => {
    if (skipNextPersistRef.current) return;
    hudStorage.saveHistory(history, dataSpace);
  }, [history, dataSpace]);

  useEffect(() => {
    if (skipNextPersistRef.current) return;
    hudStorage.saveSessionsToday(sessionsToday, dataSpace);
  }, [sessionsToday, dataSpace]);

  useEffect(() => {
    if (skipNextPersistRef.current) {
      skipNextPersistRef.current = false;
    }
  });

  useEffect(() => {
    hudStorage.saveVolume(volume);
    audioEngine.setVolume(volume);
  }, [volume]);

  const setMockMode = useCallback(
    (enabled: boolean) => {
      const nextSpace: DataSpace = enabled ? 'mock' : 'local';
      const loaded = loadSpaceState(nextSpace);
      skipNextPersistRef.current = true;
      saveMockModeFlag(enabled);
      setMockModeState(enabled);
      setNotes(loaded.notes);
      setHistory(loaded.history);
      setSessionsToday(loaded.sessionsToday);
      showToast(enabled ? 'Modo demo activado (datos mock)' : 'Modo local restaurado');
    },
    [showToast]
  );

  const resetMockData = useCallback(() => {
    const freshNotes = createMockNotes();
    const freshHistory = createMockHistory();
    saveMockModeFlag(true);
    hudStorage.saveNotes(freshNotes, 'mock');
    hudStorage.saveHistory(freshHistory, 'mock');
    hudStorage.saveSessionsToday(MOCK_SESSIONS_TODAY, 'mock');
    skipNextPersistRef.current = true;
    setMockModeState(true);
    setNotes(freshNotes);
    setHistory(freshHistory);
    setSessionsToday(MOCK_SESSIONS_TODAY);
    showToast('Datos demo restaurados');
  }, [showToast]);

  // Live header clock
  useEffect(() => {
    const tick = () => setClockLabel(formatHeaderDate(new Date()));
    tick();
    const id = window.setInterval(tick, 15000);
    return () => window.clearInterval(id);
  }, []);

  // Timer countdown loop
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerRemainingSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          audioEngine.playChime();
          if (timerMode === 'focus') {
            setSessionsToday((count) => count + 1);
            showToast('Sesión de enfoque completada');
          } else {
            showToast('Pausa finalizada · listo para volver');
          }
          setHistory((curr) => [
            ...curr.slice(-49),
            {
              id: makeId('log'),
              timestamp: Date.now(),
              command: '/temporizador',
              title: timerMode === 'focus' ? 'Sesión completada' : 'Pausa terminada',
              body: [
                timerMode === 'focus'
                  ? 'Bloque de enfoque finalizado. Se sumó +1 al contador diario.'
                  : 'El descanso terminó. Puedes iniciar un nuevo ciclo de enfoque.',
              ],
              tone: 'success',
              source: 'system',
            },
          ]);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerMode, showToast]);

  // Cleanup active voice session on unmount
  useEffect(() => {
    return () => {
      stopVoiceRef.current?.();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      audioEngine.pause();
    };
  }, []);

  const setAccent = useCallback(
    (next: AccentTheme) => {
      setAccentState(next);
      const label = ACCENT_OPTIONS.find((item) => item.id === next)?.label ?? next;
      showToast(`Acento: ${label}`);
    },
    [showToast]
  );

  const addNote = useCallback((content: string): NoteItem => {
    const newNote: NoteItem = {
      id: makeId('note'),
      content: content.trim(),
      createdAt: Date.now(),
      pinned: false,
    };
    setNotes((prev) => [newNote, ...prev]);
    return newNote;
  }, []);

  const togglePinNote = useCallback((id: string) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)));
  }, []);

  const deleteNote = useCallback((id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const selectTimerMode = useCallback((mode: TimerMode) => {
    const secs = getPresetSeconds(mode);
    setTimerRunning(false);
    setTimerModeState(mode);
    setTimerTotalSec(secs);
    setTimerRemainingSec(secs);
  }, []);

  const toggleTimerRun = useCallback(() => {
    setTimerRemainingSec((curr) => (curr <= 0 ? timerTotalSec : curr));
    setTimerRunning((prev) => !prev);
  }, [timerTotalSec]);

  const resetTimer = useCallback(() => {
    setTimerRunning(false);
    setTimerRemainingSec(timerTotalSec);
  }, [timerTotalSec]);

  const adjustTimerMinutes = useCallback(
    (deltaMinutes: number) => {
      if (timerRunning) return;
      const nextSec = Math.min(120 * 60, Math.max(60, timerRemainingSec + deltaMinutes * 60));
      setTimerRemainingSec(nextSec);
      setTimerTotalSec(nextSec);
    },
    [timerRunning, timerRemainingSec]
  );

  const setTimerDurationMinutes = useCallback((minutes: number) => {
    const secs = Math.min(120, Math.max(1, minutes)) * 60;
    setTimerRunning(false);
    setTimerTotalSec(secs);
    setTimerRemainingSec(secs);
  }, []);

  const toggleAudio = useCallback(() => {
    if (audioPlaying) {
      audioEngine.pause();
      setAudioPlaying(false);
    } else {
      void audioEngine.play(currentTrack.id, volume);
      setAudioPlaying(true);
    }
  }, [audioPlaying, currentTrack.id, volume]);

  const switchTrackByIndex = useCallback((index: number) => {
    const normalized = (index + AUDIO_TRACKS.length) % AUDIO_TRACKS.length;
    const target = AUDIO_TRACKS[normalized];
    setTrackIndex(normalized);
    void audioEngine.switchTrack(target.id);
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    showToast('Historial de consola vaciado');
  }, [showToast]);

  const runCommand = useCallback(
    (raw: string, source: 'text' | 'voice' | 'quick') => {
      const ctx: HudCommandContext = {
        accent,
        setAccent,
        notes,
        addNote,
        timerMode,
        timerRunning,
        timerRemainingSec,
        sessionsToday,
        startTimer: () => {
          setTimerRemainingSec((curr) => (curr <= 0 ? timerTotalSec : curr));
          setTimerRunning(true);
        },
        pauseTimer: () => setTimerRunning(false),
        resetTimer,
        setTimerDurationMinutes,
        setTimerMode: selectTimerMode,
        audioPlaying,
        currentTrack,
        toggleAudio,
        nextTrack: () => switchTrackByIndex(trackIndex + 1),
        clearHistory,
        mockMode,
        setMockMode,
        resetMockData,
      };

      const result = executeCommand(raw, ctx);
      if (result.skipLog) return;

      const entry: ConsoleEntry = {
        id: makeId('log'),
        timestamp: Date.now(),
        command: raw.trim(),
        title: result.title,
        body: result.body,
        tone: result.tone,
        source,
      };
      setHistory((prev) => [...prev.slice(-49), entry]);
    },
    [
      accent,
      setAccent,
      notes,
      addNote,
      timerMode,
      timerRunning,
      timerRemainingSec,
      timerTotalSec,
      sessionsToday,
      resetTimer,
      setTimerDurationMinutes,
      selectTimerMode,
      audioPlaying,
      currentTrack,
      toggleAudio,
      switchTrackByIndex,
      trackIndex,
      clearHistory,
      mockMode,
      setMockMode,
      resetMockData,
    ]
  );

  const runCommandRef = useRef(runCommand);
  runCommandRef.current = runCommand;

  const toggleVoice = useCallback(() => {
    if (voiceActive) {
      stopVoiceRef.current?.();
      stopVoiceRef.current = null;
      setVoiceActive(false);
      setVoiceMode(null);
      setVoicePreview('');
      return;
    }

    setVoiceActive(true);
    setVoicePreview('');
    stopVoiceRef.current = startVoiceCapture(
      (interim, mode) => {
        setVoiceMode(mode);
        setVoicePreview(interim);
      },
      (result) => {
        stopVoiceRef.current = null;
        setVoiceActive(false);
        setVoiceMode(null);
        setVoicePreview('');
        runCommandRef.current(result.transcript, 'voice');
        showToast(
          result.mode === 'live' ? 'Comando de voz ejecutado' : 'Voz simulada ejecutada'
        );
      },
      () => {
        stopVoiceRef.current = null;
        setVoiceActive(false);
        setVoiceMode(null);
        setVoicePreview('');
      }
    );
  }, [voiceActive, showToast]);

  // Global keyboard shortcuts: Ctrl/Cmd+K focuses console, Ctrl/Cmd+Shift+T cycles accent
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setMobileView('console');
        window.requestAnimationFrame(() => consoleInputRef.current?.focus());
      } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        const order: AccentTheme[] = ['cyan', 'amber', 'violet'];
        const next = order[(order.indexOf(accent) + 1) % order.length];
        setAccent(next);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [accent, setAccent]);

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Compact Top Bar (<= 56px, 3 clean zones) */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[#0A0C0F]/90 backdrop-blur-md hud-safe-top">
        <div className="mx-auto flex h-12 sm:h-14 w-full max-w-[1280px] items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-element brand wordmark */}
          <span className="font-display text-[16px] sm:text-[18px] font-semibold tracking-[0.06em] text-[var(--text-primary)] whitespace-nowrap shrink-0">
            KAIROS HUD
          </span>

          {/* Zone 2: Quiet live clock/date */}
          <span className="hidden sm:inline-block font-mono-tabular text-xs text-[var(--text-muted)] whitespace-nowrap shrink-0">
            {clockLabel}
          </span>

          {/* Zone 3: Chromatic Accent Switcher */}
          <div
            role="group"
            aria-label="Selector de acento cromático"
            className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[#111419] p-1 shrink-0"
          >
            {ACCENT_OPTIONS.map((opt) => {
              const active = opt.id === accent;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAccent(opt.id)}
                  aria-pressed={active}
                  aria-label={`Acento ${opt.label}`}
                  title={`Acento ${opt.label}`}
                  className={`hud-focus-ring whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-md px-2 sm:px-2.5 py-1 text-xs font-medium min-h-[28px] transition-colors duration-150 ${
                    active
                      ? 'bg-white/[0.08] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: opt.hex }}
                  />
                  <span className="hidden md:inline">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Command Workspace */}
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 pt-4 pb-20 sm:px-6 sm:pt-6 lg:pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 lg:items-stretch">
          {/* Primary Focal Anchor: Central Console */}
          <div className={`${mobileView === 'console' ? 'block' : 'hidden'} lg:block lg:col-span-7`}>
            <CommandConsole
              entries={history}
              inputRef={consoleInputRef}
              voiceActive={voiceActive}
              voiceMode={voiceMode}
              voicePreview={voicePreview}
              onExecute={runCommand}
              onToggleVoice={toggleVoice}
              onClearHistory={clearHistory}
            />
          </div>

          {/* Right Column: Focus Timer + Visual Audio Player */}
          <div
            className={`${
              mobileView === 'focus' || mobileView === 'audio' ? 'flex' : 'hidden'
            } lg:flex flex-col gap-4 sm:gap-5 lg:col-span-5`}
          >
            <div className={`${mobileView === 'focus' ? 'block' : 'hidden'} lg:block`}>
              <FocusTimer
                mode={timerMode}
                remainingSec={timerRemainingSec}
                totalSec={timerTotalSec}
                running={timerRunning}
                sessionsToday={sessionsToday}
                onSelectMode={selectTimerMode}
                onToggleRun={toggleTimerRun}
                onReset={resetTimer}
                onAdjustMinutes={adjustTimerMinutes}
              />
            </div>

            <div className={`${mobileView === 'audio' ? 'block' : 'hidden'} lg:block lg:flex-1`}>
              <AudioPlayer
                track={currentTrack}
                playing={audioPlaying}
                volume={volume}
                voiceActive={voiceActive}
                visualizerMode={visualizerMode}
                accentHex={accentHex}
                onTogglePlay={toggleAudio}
                onPrevTrack={() => switchTrackByIndex(trackIndex - 1)}
                onNextTrack={() => switchTrackByIndex(trackIndex + 1)}
                onSelectTrack={(target) => {
                  const idx = AUDIO_TRACKS.findIndex((t) => t.id === target.id);
                  if (idx !== -1) switchTrackByIndex(idx);
                }}
                onVolumeChange={setVolume}
                onVisualizerModeChange={setVisualizerMode}
              />
            </div>
          </div>

          {/* Bottom Full-Width Row: Instant Notes */}
          <div className={`${mobileView === 'notes' ? 'block' : 'hidden'} lg:block lg:col-span-12`}>
            <NotesPanel
              notes={notes}
              onAddNote={(content) => {
                addNote(content);
                showToast('Nota guardada');
              }}
              onTogglePin={togglePinNote}
              onDeleteNote={deleteNote}
            />
          </div>
        </div>

        {/* Quiet Data-Source Switcher (Real Local vs Isolated Mock Data) */}
        <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-2 min-w-0">
            <Database className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
            <span className="text-[var(--text-secondary)] font-medium">
              {mockMode ? 'Modo demo (datos mock)' : 'Datos locales'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">
              {mockMode
                ? 'Espacio aislado de prueba; tus registros reales están intactos.'
                : 'Almacenamiento real en el navegador sin datos ficticios.'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {mockMode && (
              <button
                type="button"
                onClick={resetMockData}
                className="hud-focus-ring whitespace-nowrap min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[#0D1014] px-3 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reiniciar demo</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setMockMode(!mockMode)}
              aria-pressed={mockMode}
              className="hud-focus-ring whitespace-nowrap min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors"
              style={{
                backgroundColor: mockMode ? 'var(--accent-soft)' : '#0D1014',
                borderColor: mockMode ? 'var(--accent-border)' : 'var(--border-subtle)',
                color: mockMode ? 'var(--accent-text)' : 'var(--text-primary)',
              }}
            >
              <span>{mockMode ? 'Volver a local' : 'Activar modo demo'}</span>
            </button>
          </div>
        </footer>
      </main>

      {/* Subtle transient feedback toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="hud-enter fixed bottom-[68px] lg:bottom-6 left-1/2 -translate-x-1/2 z-40 rounded-xl border border-[var(--accent-border)] bg-[#141820]/95 backdrop-blur-md px-4 py-2 text-xs font-medium text-[var(--text-primary)] shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}

      {/* Mobile Bottom Tab Bar (52px, <= 15% combined sticky height with 48px header) */}
      <nav
        aria-label="Navegación móvil"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--border-subtle)] bg-[#0A0C0F]/95 backdrop-blur-md hud-safe-bottom"
      >
        <div className="grid grid-cols-4 h-[52px]">
          {MOBILE_TABS.map((tab) => {
            const active = mobileView === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMobileView(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`hud-focus-ring relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
                  active ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-5 right-5 h-[2px] rounded-b-full"
                    style={{ backgroundColor: 'var(--accent)' }}
                  />
                )}
                <Icon className="h-[18px] w-[18px]" />
                <span className="text-[11px] font-medium leading-none">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
