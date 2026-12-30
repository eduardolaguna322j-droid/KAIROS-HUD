/**
 * Voice input adapter: uses the browser Web Speech API when available,
 * and gracefully falls back to a realistic simulated command capture.
 * Swap this module to integrate real streaming STT APIs later.
 */

export interface VoiceSessionResult {
  transcript: string;
  mode: 'live' | 'simulated';
}

const SIMULATED_PHRASES = [
  '/estado',
  '/nota Preparar resumen semanal antes del viernes',
  '/temporizador iniciar',
  '/audio play',
  '/tema ambar',
  '/ayuda',
];

let phraseCursor = 0;

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstanceLike;

function getSpeechCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function supportsNativeVoice(): boolean {
  return getSpeechCtor() !== null;
}

export function startVoiceCapture(
  onInterim: (text: string, mode: 'live' | 'simulated') => void,
  onFinal: (result: VoiceSessionResult) => void,
  onCancel: () => void
): () => void {
  const Ctor = getSpeechCtor();

  if (Ctor) {
    let settled = false;
    const recognition = new Ctor();
    recognition.lang = 'es-ES';
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0].transcript;
      }
      const trimmed = combined.trim();
      if (trimmed) {
        settled = true;
        onInterim(trimmed, 'live');
        onFinal({ transcript: trimmed, mode: 'live' });
      }
    };

    recognition.onerror = () => {
      if (!settled) {
        settled = true;
        runSimulation(onInterim, onFinal);
      }
    };

    recognition.onend = () => {
      if (!settled) {
        onCancel();
      }
    };

    try {
      recognition.start();
      return () => {
        settled = true;
        try {
          recognition.stop();
        } catch {
          // Ignore stop errors
        }
      };
    } catch {
      return runSimulation(onInterim, onFinal);
    }
  }

  return runSimulation(onInterim, onFinal);
}

function runSimulation(
  onInterim: (text: string, mode: 'live' | 'simulated') => void,
  onFinal: (result: VoiceSessionResult) => void
): () => void {
  const target = SIMULATED_PHRASES[phraseCursor % SIMULATED_PHRASES.length];
  phraseCursor += 1;

  let cancelled = false;
  const words = target.split(' ');
  const timers: number[] = [];

  words.forEach((_, idx) => {
    const t = window.setTimeout(() => {
      if (cancelled) return;
      const partial = words.slice(0, idx + 1).join(' ');
      onInterim(partial, 'simulated');
    }, 260 + idx * 240);
    timers.push(t);
  });

  const doneTimer = window.setTimeout(() => {
    if (cancelled) return;
    onFinal({ transcript: target, mode: 'simulated' });
  }, 360 + words.length * 240);
  timers.push(doneTimer);

  return () => {
    cancelled = true;
    timers.forEach((id) => window.clearTimeout(id));
  };
}
