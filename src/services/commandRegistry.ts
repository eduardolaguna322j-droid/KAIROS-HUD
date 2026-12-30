import { ACCENT_OPTIONS, AccentTheme, CommandResult, HudCommand, HudCommandContext } from '../types/hud';
import { getMockServiceSnapshot } from './mockData';

function formatSeconds(sec: number): string {
  const safe = Math.max(0, sec);
  const mm = String(Math.floor(safe / 60)).padStart(2, '0');
  const ss = String(safe % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function normalizeThemeToken(raw: string): AccentTheme | null {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (cleaned === 'cian' || cleaned === 'cyan') return 'cyan';
  if (cleaned === 'ambar' || cleaned === 'amber') return 'amber';
  if (cleaned === 'violeta' || cleaned === 'violet') return 'violet';
  return null;
}

const accentLabel = (theme: AccentTheme): string =>
  ACCENT_OPTIONS.find((item) => item.id === theme)?.label ?? theme;

/**
 * Central command registry. To connect external APIs later (weather, calendar, LLM),
 * append a new HudCommand definition with an async-ready handler.
 */
export const HUD_COMMANDS: HudCommand[] = [
  {
    name: '/ayuda',
    aliases: ['/help', '/?'],
    usage: '/ayuda',
    summary: 'Lista todos los comandos y atajos de teclado disponibles.',
    execute: () => ({
      title: 'Comandos disponibles',
      body: [
        '/ayuda — Muestra esta guía de comandos.',
        '/estado — Resumen actual de temporizador, audio, notas y acento.',
        '/nota <texto> — Guarda una nota instantánea al momento.',
        '/tema <cian|ambar|violeta> — Cambia el acento cromático y lo guarda.',
        '/temporizador [iniciar|pausa|reiniciar|minutos] — Controla el enfoque.',
        '/audio [play|pausa|siguiente] — Controla el reproductor ambiental.',
        '/demo [activar|desactivar|reiniciar] — Alterna datos mockeados aislados.',
        '/limpiar — Vacía el historial de la consola.',
        'Atajos: Ctrl+K enfoca la barra · Tab autocompleta · ↑↓ navega historial.',
      ],
      tone: 'info',
    }),
  },
  {
    name: '/estado',
    aliases: ['/status'],
    usage: '/estado',
    summary: 'Consulta el estado en tiempo real de todos los módulos locales.',
    execute: (_, ctx) => {
      const timerLabel = ctx.timerRunning
        ? `En marcha (${formatSeconds(ctx.timerRemainingSec)})`
        : `En espera (${formatSeconds(ctx.timerRemainingSec)})`;
      const audioLabel = ctx.audioPlaying
        ? `Reproduciendo: ${ctx.currentTrack.title}`
        : `Pausado: ${ctx.currentTrack.title}`;
      const pinnedCount = ctx.notes.filter((n) => n.pinned).length;
      const lines = [
        `Origen de datos: ${ctx.mockMode ? 'Modo demo (mockeado)' : 'Almacenamiento local'}`,
        `Temporizador: ${timerLabel} · ${ctx.sessionsToday} ${ctx.sessionsToday === 1 ? 'sesión' : 'sesiones'} hoy`,
        `Audio visual: ${audioLabel}`,
        `Notas guardadas: ${ctx.notes.length} (${pinnedCount} fijadas)`,
        `Acento cromático: ${accentLabel(ctx.accent)} (guardado en localStorage)`,
      ];
      if (ctx.mockMode) {
        const snap = getMockServiceSnapshot();
        lines.push(`Agenda demo: ${snap.nextEvent} · Tareas demo: ${snap.openTasks} · Clima demo: ${snap.ambientTempC} °C (${snap.city})`);
      }
      return {
        title: ctx.mockMode ? 'Estado actual (demo)' : 'Estado actual',
        body: lines,
        tone: 'info',
      };
    },
  },
  {
    name: '/nota',
    aliases: ['/note'],
    usage: '/nota <texto>',
    summary: 'Crea y guarda una nota instantánea desde la consola.',
    execute: (args, ctx) => {
      const text = args.trim();
      if (!text) {
        return {
          title: 'Falta el contenido de la nota',
          body: ['Usa /nota seguido del texto. Ejemplo: /nota Comprar cables USB-C.'],
          tone: 'warning',
        };
      }
      ctx.addNote(text);
      return {
        title: 'Nota guardada',
        body: [`"${text}" se añadió a tus notas instantáneas.`],
        tone: 'success',
      };
    },
  },
  {
    name: '/tema',
    aliases: ['/acento', '/theme'],
    usage: '/tema <cian|ambar|violeta>',
    summary: 'Cambia el acento cromático entre cian, ámbar y violeta.',
    suggestions: ['cian', 'ambar', 'violeta'],
    execute: (args, ctx) => {
      const raw = args.trim();
      if (!raw) {
        const order: AccentTheme[] = ['cyan', 'amber', 'violet'];
        const next = order[(order.indexOf(ctx.accent) + 1) % order.length];
        ctx.setAccent(next);
        return {
          title: 'Acento actualizado',
          body: [`Se rotó el acento a ${accentLabel(next)}. Preferencia guardada.`],
          tone: 'success',
        };
      }
      const target = normalizeThemeToken(raw);
      if (!target) {
        return {
          title: 'Acento no reconocido',
          body: ['Opciones válidas: cian, ámbar o violeta.'],
          tone: 'warning',
        };
      }
      ctx.setAccent(target);
      return {
        title: 'Acento actualizado',
        body: [`Interfaz configurada en tono ${accentLabel(target)}.`],
        tone: 'success',
      };
    },
  },
  {
    name: '/temporizador',
    aliases: ['/timer', '/enfoque'],
    usage: '/temporizador [iniciar|pausa|reiniciar|1-120]',
    summary: 'Gestiona el temporizador de enfoque por teclado.',
    suggestions: ['iniciar', 'pausa', 'reiniciar', '25', '15', '5'],
    execute: (args, ctx) => {
      const token = args
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

      if (!token) {
        return {
          title: 'Temporizador',
          body: [
            `Tiempo actual: ${formatSeconds(ctx.timerRemainingSec)} (${ctx.timerRunning ? 'en marcha' : 'en espera'}).`,
            'Usa: /temporizador iniciar, pausa, reiniciar o un número de minutos.',
          ],
          tone: 'info',
        };
      }
      if (token === 'iniciar' || token === 'start' || token === 'play') {
        ctx.startTimer();
        return {
          title: 'Enfoque iniciado',
          body: [`Cuenta regresiva activa desde ${formatSeconds(ctx.timerRemainingSec)}.`],
          tone: 'success',
        };
      }
      if (token === 'pausa' || token === 'pausar' || token === 'stop') {
        ctx.pauseTimer();
        return {
          title: 'Temporizador en pausa',
          body: [`Quedan ${formatSeconds(ctx.timerRemainingSec)}.`],
          tone: 'info',
        };
      }
      if (token === 'reiniciar' || token === 'reset') {
        ctx.resetTimer();
        return {
          title: 'Temporizador reiniciado',
          body: ['Se restauró la duración del modo actual.'],
          tone: 'info',
        };
      }
      const mins = Number(token);
      if (Number.isInteger(mins) && mins >= 1 && mins <= 120) {
        ctx.setTimerDurationMinutes(mins);
        return {
          title: 'Duración ajustada',
          body: [`Temporizador configurado a ${mins} min.`],
          tone: 'success',
        };
      }
      return {
        title: 'Parámetro inválido',
        body: ['Usa iniciar, pausa, reiniciar o un número entero entre 1 y 120.'],
        tone: 'warning',
      };
    },
  },
  {
    name: '/audio',
    aliases: ['/musica', '/sonido'],
    usage: '/audio [play|pausa|siguiente]',
    summary: 'Controla el sintetizador ambiental y el ecualizador.',
    suggestions: ['play', 'pausa', 'siguiente'],
    execute: (args, ctx) => {
      const token = args.trim().toLowerCase();
      if (!token) {
        ctx.toggleAudio();
        return {
          title: ctx.audioPlaying ? 'Audio pausado' : 'Audio activado',
          body: [`Pista actual: ${ctx.currentTrack.title}.`],
          tone: 'info',
        };
      }
      if (token === 'play' || token === 'iniciar') {
        if (!ctx.audioPlaying) ctx.toggleAudio();
        return {
          title: 'Reproduciendo ambiente',
          body: [`Pista activa: ${ctx.currentTrack.title}.`],
          tone: 'success',
        };
      }
      if (token === 'pausa' || token === 'pausar' || token === 'stop') {
        if (ctx.audioPlaying) ctx.toggleAudio();
        return {
          title: 'Audio pausado',
          body: ['El ecualizador permanece en reposo.'],
          tone: 'info',
        };
      }
      if (token === 'siguiente' || token === 'next') {
        ctx.nextTrack();
        return {
          title: 'Pista cambiada',
          body: ['Se avanzó a la siguiente textura sonora.'],
          tone: 'success',
        };
      }
      return {
        title: 'Opción desconocida',
        body: ['Usa /audio play, /audio pausa o /audio siguiente.'],
        tone: 'warning',
      };
    },
  },
  {
    name: '/demo',
    aliases: ['/mock'],
    usage: '/demo [activar|desactivar|reiniciar]',
    summary: 'Activa o desactiva datos mockeados sin tocar tus datos reales.',
    suggestions: ['activar', 'desactivar', 'reiniciar'],
    execute: (args, ctx) => {
      const token = args
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

      if (!token) {
        ctx.setMockMode(!ctx.mockMode);
        return {
          title: ctx.mockMode ? 'Modo local restaurado' : 'Modo demo activado',
          body: [
            ctx.mockMode
              ? 'Se volvieron a cargar tus datos locales.'
              : 'Se cargaron notas e historial de ejemplo desde src/services/mockData.ts.',
          ],
          tone: 'info',
          skipLog: true,
        };
      }
      if (token === 'activar' || token === 'on' || token === 'si') {
        ctx.setMockMode(true);
        return {
          title: 'Modo demo activado',
          body: ['Datos simulados cargados en un espacio separado.'],
          tone: 'success',
          skipLog: true,
        };
      }
      if (token === 'desactivar' || token === 'off' || token === 'no' || token === 'local') {
        ctx.setMockMode(false);
        return {
          title: 'Modo local restaurado',
          body: ['Volviste a tu espacio de datos locales.'],
          tone: 'info',
          skipLog: true,
        };
      }
      if (token === 'reiniciar' || token === 'reset') {
        ctx.resetMockData();
        return {
          title: 'Demo reiniciada',
          body: ['Se restauró el conjunto inicial de datos simulados.'],
          tone: 'success',
          skipLog: true,
        };
      }
      return {
        title: 'Opción desconocida',
        body: ['Usa /demo activar, /demo desactivar o /demo reiniciar.'],
        tone: 'warning',
      };
    },
  },
  {
    name: '/limpiar',
    aliases: ['/clear'],
    usage: '/limpiar',
    summary: 'Limpia el historial visible de la consola.',
    execute: (_, ctx) => {
      ctx.clearHistory();
      return {
        title: 'Consola limpia',
        body: [],
        tone: 'info',
        skipLog: true,
      };
    },
  },
];

export interface AutocompleteSuggestion {
  value: string;
  label: string;
  summary: string;
}

export function getAutocompleteSuggestions(input: string): AutocompleteSuggestion[] {
  const trimmed = input.trimStart();
  if (!trimmed.startsWith('/')) return [];

  const spaceIndex = trimmed.indexOf(' ');
  if (spaceIndex === -1) {
    const query = trimmed.toLowerCase();
    return HUD_COMMANDS.filter(
      (cmd) =>
        cmd.name.startsWith(query) ||
        cmd.aliases?.some((alias) => alias.startsWith(query))
    ).map((cmd) => ({
      value: cmd.suggestions?.length ? `${cmd.name} ` : cmd.name,
      label: cmd.usage,
      summary: cmd.summary,
    }));
  }

  const cmdToken = trimmed.slice(0, spaceIndex).toLowerCase();
  const argQuery = trimmed.slice(spaceIndex + 1).trimStart().toLowerCase();
  const matched = HUD_COMMANDS.find(
    (cmd) => cmd.name === cmdToken || cmd.aliases?.includes(cmdToken)
  );
  if (!matched || !matched.suggestions) return [];

  return matched.suggestions
    .filter((sug) => sug.toLowerCase().startsWith(argQuery))
    .map((sug) => ({
      value: `${matched.name} ${sug}`,
      label: `${matched.name} ${sug}`,
      summary: matched.summary,
    }));
}

export function executeCommand(rawInput: string, ctx: HudCommandContext): CommandResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      title: 'Entrada vacía',
      body: ['Escribe un comando o pulsa el botón de voz.'],
      tone: 'warning',
    };
  }

  if (!trimmed.startsWith('/')) {
    // Free text acts as an instant note capture shortcut for natural UX
    ctx.addNote(trimmed);
    return {
      title: 'Nota rápida registrada',
      body: [
        `Se guardó "${trimmed}" en tus notas instantáneas.`,
        'Tip: antepón "/" para ejecutar comandos como /ayuda o /estado.',
      ],
      tone: 'success',
    };
  }

  const spaceIndex = trimmed.indexOf(' ');
  const cmdName = (spaceIndex === -1 ? trimmed : trimmed.slice(0, spaceIndex)).toLowerCase();
  const args = spaceIndex === -1 ? '' : trimmed.slice(spaceIndex + 1);

  const command = HUD_COMMANDS.find(
    (cmd) => cmd.name === cmdName || cmd.aliases?.includes(cmdName)
  );

  if (!command) {
    return {
      title: `Comando no encontrado: ${cmdName}`,
      body: ['Escribe /ayuda para consultar la lista completa de comandos.'],
      tone: 'error',
    };
  }

  return command.execute(args, ctx);
}
