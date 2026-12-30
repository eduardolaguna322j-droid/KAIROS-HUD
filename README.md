# KAIROS HUD

Centro de comandos personal con estética futurista minimalista y adaptable a escritorio y móvil (tipo WebView / Capacitor).

## Qué problema resuelve

Centraliza en una sola interfaz compacta cuatro utilidades diarias que suelen dispersarse en distintas pestañas o apps:

- **Consola rápida** con voz/texto, autocompletado e historial persistente.
- **Temporizador de enfoque** con bloques configurables y conteo diario.
- **Notas instantáneas** con captura inmediata, búsqueda y fijado.
- **Audio ambiental visual** sintetizado localmente con ecualizador animado en `<canvas>`.

Funciona sin backend obligatorio y está diseñado para reemplazar sus módulos locales por APIs reales sin reescribir la UI.

## Stack

- **UI:** React 19, TypeScript, Tailwind CSS v4
- **Build:** Vite
- **Iconos:** `lucide-react`
- **Tipografía:** `Outfit` (títulos), `Manrope` (interfaz) y `JetBrains Mono` (números tabulares y comandos)
- **Capacidades nativas del navegador:** Web Audio API (síntesis + FFT para Canvas), Web Speech API (voz con simulación de respaldo), `localStorage`

## Decisiones de UX

- **Minimalismo sin exceso de neón:** superficie oscura mate (`#0A0C0F`), contraste jerárquico limpio y un único acento cromático (cian, ámbar o violeta) guardado en `localStorage`.
- **Ergonomía escritorio + móvil WebView:** en escritorio muestra todo el panel en una rejilla equilibrada de dos columnas; en móvil usa una barra inferior compacta (`52px`) con áreas seguras (`viewport-fit=cover` y `env(safe-area-inset-*)`).
- **Teclado primero:**
  - `Ctrl+K` / `Cmd+K` enfoca la consola de comandos.
  - `Tab` autocompleta sugerencias (`/ayuda`, `/estado`, `/nota`, `/tema`, `/temporizador`, `/audio`, `/demo`, `/limpiar`).
  - `↑` / `↓` recorre sugerencias o el historial de comandos.
  - `Ctrl+Shift+T` / `Cmd+Shift+T` rota el acento cromático.
- **Feedback claro y accesible:** todos los controles respetan `focus-visible`, etiquetas ARIA, `prefers-reduced-motion` y estados acompañados de texto e icono (sin depender solo del color).

## Modo de datos mockeados

Los datos de prueba están completamente aislados de los datos locales del usuario:

- **Archivo dedicado:** `src/services/mockData.ts` contiene las notas de ejemplo, el historial demo, el contador de sesiones y el resumen simulado de agenda/clima/tareas.
- **Persistencia separada:** `src/services/storage.ts` guarda los registros reales bajo claves `kairos_hud_*` y los mockeados bajo `kairos_hud_mock_*`. Activar o desactivar la demo nunca sobrescribe tus datos reales.
- **Cómo alternarlo:** desde el botón **Activar modo demo / Volver a local** al pie del panel, o escribiendo en la consola:
  - `/demo activar` — carga el espacio mockeado.
  - `/demo desactivar` — vuelve a tus datos locales.
  - `/demo reiniciar` — restaura los datos mockeados originales.

Para conectar servicios reales más adelante, sustituye `src/services/mockData.ts`, el adaptador de voz (`src/services/voiceService.ts`) o añade nuevos comandos en `src/services/commandRegistry.ts`.

## Capturas y demo

- **Demo interactiva:** [Abrir KAIROS HUD](https://ais-pre-2v6yuruhggfzdtfv56doun-153746979166.us-east1.run.app)
- **Capturas:** añade tus capturas locales en `docs/screenshots/` siguiendo esta estructura:

| Vista | Ruta sugerida |
| --- | --- |
| Escritorio (Cian) | `docs/screenshots/desktop-cyan.png` |
| Escritorio (Ámbar / Demo) | `docs/screenshots/desktop-amber-demo.png` |
| Móvil WebView | `docs/screenshots/mobile-webview.png` |

## Ejecución local

```bash
npm install
npm run dev
```

Compilación de producción:

```bash
npm run build
```
