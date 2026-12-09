# Umbral

Entrenador personal para correr: arma tu plan para un 5K, 10K, media maratón o maratón y lo ajusta cada
día con tus datos de Strava o Garmin y con cómo amaneciste (pulso en reposo, variabilidad del pulso,
sueño, energía y dolor). Cada ajuste explica qué cambió y por qué.

- Fórmulas publicadas y explicables: VDOT de Daniels y Gilbert, TRIMP y modelo de Banister, zonas de
  Karvonen, estimación de forma por pulso (Swain y Leutholtz). Ver `/metodologia`.
- Local-first: tus datos viven en tu navegador. Los archivos del reloj se leen en tu equipo.
- Next.js 16, TypeScript, Tailwind 4, Zod, Vitest y Playwright.

```powershell
pnpm install
pnpm dev        # http://localhost:3195
pnpm check      # tipos, lint, formato y pruebas
```

Contexto completo en `CLAUDE.md`, `PLAN.md` y `DECISIONS.md`.
