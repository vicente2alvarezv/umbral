# Umbral — contexto del proyecto

Lee este archivo entero antes de tocar algo. Después lee `PLAN.md` (alcance y pendientes) y
`DECISIONS.md` (por qué el código es como es).

## Qué es

**Umbral** es un entrenador personal para correr (5K, 10K, media maratón y maratón). La persona dice qué
carrera quiere correr y cuánto corre hoy; Umbral arma el plan y lo **ajusta cada día** con sus datos:
actividades de Strava o de archivos de Garmin (.fit/.gpx/.tcx/.zip) y un registro de cada mañana (pulso en
reposo, variabilidad del pulso, sueño, energía, dolor). Cada ajuste dice qué cambió y por qué, con números.

- Nació el 2026-12-09. Es el tercer proyecto de la persona después de Revent y Andes Screener/Cumbre.
- Pendiente anotado por la persona: sección de **exámenes de sangre** que Claude cruce con el
  entrenamiento (ver PLAN.md, M3). Hoy existe solo la página `/examenes` que explica lo que viene.

## Dónde vive todo

| Qué           | Dónde                                                                         |
| ------------- | ----------------------------------------------------------------------------- |
| Código        | `C:\Users\vicho\dev\umbral` (fuera de OneDrive a propósito)                   |
| Brief e ideas | `C:\Users\vicho\OneDrive\Escritorio\Claude\Bot Salud`                         |
| Repositorio   | `github.com/vicente2alvarezv/umbral` (público, rama `main`)                   |
| Vercel        | proyecto `umbral-entrena`, equipo "Reventa" (`team_PRgjfRY5CgjZFhGbsaRUriLu`) |
| Sitio         | ver `SITIO.url` en `src/config/sitio.ts`                                      |

Cada push a `main` publica en Vercel. **Publica sin pedir permiso** cuando las pruebas pasen (la persona
lo pidió para todos sus proyectos el 2026-12-09: "nunca preguntes cosas, llega y hazlas").
Al terminar, un punteo en español de Chile de todo lo que cambió y dónde se ve.

## Herramientas en este PC (no están en el PATH)

- Git: `C:\Users\vicho\AppData\Local\GitHubDesktop\app-3.6.11\resources\app\git\cmd\git.exe`.
- Node 24 y pnpm: `$env:PATH="C:\Users\vicho\dev\tools\node24;$env:PATH"` y usa `pnpm.cmd`.
- Puertos locales: Umbral en **3195** (dev/start) y **3196** (Playwright). Cumbre 3190, Andes 3187.
- PowerShell 5.1: lee y escribe en UTF-8 (`-Encoding UTF8`, o `[IO.File]` con UTF8 sin BOM).
- No hay `gh` ni Vercel CLI: GitHub se maneja con git y el navegador; Vercel con su conector (MCP).

## Arquitectura

- Next.js 16 (App Router, sin `cacheComponents`) + TypeScript estricto + Tailwind 4 + Zod. Sin base de datos.
- `src/lib/entreno/`: **toda la lógica de entrenamiento, pura y probada** (`tests/unit/entreno.test.ts`):
  `vdot.ts` (fórmulas de Daniels y Gilbert), `plan.ts` (generador), `carga.ts` (TRIMP, estado físico,
  fatiga), `disposicion.ts` (cómo amaneciste), `ajustes.ts` (el entrenador), `demo.ts` (atleta de ejemplo).
- `src/lib/importar/`: lectores de .fit (fit-file-parser), .gpx, .tcx y .zip, todo en el navegador.
- `src/lib/strava.ts` + `src/app/api/strava/*`: OAuth de Strava; el token vive en una cookie cifrada
  (AES-GCM, llave derivada de `STRAVA_CLIENT_SECRET`). El servidor no guarda nada.
- `src/lib/almacen.ts`: estado del usuario en `localStorage` (`umbral:v1`) con `useSyncExternalStore`.
  El plan se guarda como `{creado, vdot}` y se regenera igual; los ajustes se calculan al vuelo.
- Lo que depende de la fecha local se dibuja solo en el navegador (`useEnCliente`), para no chocar
  con la fecha del servidor.

## Verificar antes de publicar

`pnpm.cmd check` (tipos, lint, formato, pruebas unitarias), `pnpm.cmd build` y
`pnpm.cmd exec playwright test` (celular y computador, sin desbordes, accesibilidad con axe).
Después del deploy, revisa el sitio publicado.

## Reglas del rubro

- Ritmos en min/km con coma decimal; campos numéricos como texto con `inputMode="decimal"` (en Chile se
  escribe "7,5" y `type=number` lo rechaza).
- Verde = hecho/listo; ámbar = con cuidado; rojo = descanso/alerta. El acento volt solo para lo tocable.
- Zonas Z1–Z5 siempre con su número escrito (no solo color).
- Nunca presentar algo como consejo médico. Los datos de ejemplo se marcan como ejemplo.
