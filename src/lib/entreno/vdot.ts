// Ritmos y predicciones con las fórmulas de Jack Daniels y Jimmy Gilbert
// ("Oxygen Power", 1979), las mismas de las tablas VDOT de "Daniels' Running Formula".
//
// v = velocidad en metros por minuto, t = minutos.
// VO2 que cuesta correr a v:      -4,60 + 0,182258·v + 0,000104·v²
// Fracción del VO2máx que se sostiene t minutos:
//   0,8 + 0,1894393·e^(-0,012778·t) + 0,2989558·e^(-0,1932605·t)
// VDOT = VO2 de la carrera / fracción sostenible.

import type { Ritmos } from "./tipos";

export function costoVo2(vMetrosMin: number): number {
  return -4.6 + 0.182258 * vMetrosMin + 0.000104 * vMetrosMin * vMetrosMin;
}

export function fraccionSostenible(minutos: number): number {
  return (
    0.8 + 0.1894393 * Math.exp(-0.012778 * minutos) + 0.2989558 * Math.exp(-0.1932605 * minutos)
  );
}

/** VDOT de una carrera: distancia en metros, tiempo en segundos. */
export function vdotDeCarrera(distanciaM: number, tiempoS: number): number {
  const t = tiempoS / 60;
  return costoVo2(distanciaM / t) / fraccionSostenible(t);
}

/** Velocidad (m/min) a la que correr cuesta exactamente ese VO2. */
export function velocidadParaVo2(vo2: number): number {
  const a = 0.000104;
  const b = 0.182258;
  const c = -4.6 - vo2;
  return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
}

/** Ritmo (s/km) al correr a una fracción del VDOT. */
export function ritmoAFraccion(vdot: number, fraccion: number): number {
  return 60_000 / velocidadParaVo2(vdot * fraccion);
}

/** Tiempo (s) que predice el VDOT para una distancia. Búsqueda binaria: el VDOT baja con t. */
export function predecirTiempo(vdot: number, distanciaM: number): number {
  let lo = 1; // minutos
  let hi = 900;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (vdotDeCarrera(distanciaM, mid * 60) > vdot) lo = mid;
    else hi = mid;
  }
  return ((lo + hi) / 2) * 60;
}

/** Ritmos de entrenamiento según Daniels: suave, maratón, umbral, series (VO2máx) y rápido. */
export function ritmosDeVdot(vdot: number): Ritmos {
  return {
    // Suave: 62 % a 70 % del VO2máx (el rango cómodo de conversación).
    suave: {
      min: Math.round(ritmoAFraccion(vdot, 0.7)),
      max: Math.round(ritmoAFraccion(vdot, 0.62)),
    },
    maraton: Math.round(predecirTiempo(vdot, 42195) / 42.195),
    media: Math.round(predecirTiempo(vdot, 21097.5) / 21.0975),
    // Umbral: lo que se sostiene cerca de una hora (~88 %).
    umbral: Math.round(ritmoAFraccion(vdot, 0.88)),
    // Series: ~97,5 % del VO2máx (lo que se sostiene unos 10 a 12 minutos).
    series: Math.round(ritmoAFraccion(vdot, 0.975)),
    rapido: Math.round(ritmoAFraccion(vdot, 1.05)),
  };
}

/**
 * VDOT aproximado a partir del ritmo de trote cómodo, para quien no tiene una marca:
 * se supone que ese ritmo es ~66 % del VO2máx (centro del rango suave).
 */
export function vdotDeRitmoComodo(segundosPorKm: number): number {
  const v = 60_000 / segundosPorKm;
  return costoVo2(v) / 0.66;
}

/**
 * VDOT estimado por el pulso en un rodaje constante (sin carrera): el porcentaje de la
 * reserva de pulso se parece al porcentaje de la reserva de VO2 (Swain y Leutholtz, 1997).
 * VO2máx ≈ 3,5 + (VO2 del ritmo − 3,5) / %reserva.
 */
export function vdotPorPulso(
  velocidadMs: number,
  fcMedia: number,
  fcReposo: number,
  fcMax: number,
): number | null {
  const reserva = (fcMedia - fcReposo) / (fcMax - fcReposo);
  if (!(reserva > 0.45 && reserva < 0.95)) return null;
  const vo2 = costoVo2(velocidadMs * 60);
  if (vo2 <= 3.5) return null;
  return 3.5 + (vo2 - 3.5) / reserva;
}

export function acotar(x: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, x));
}
