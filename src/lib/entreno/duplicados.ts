import { diaDeIso } from "./fechas";
import type { Actividad } from "./tipos";

// La misma sesión llega a veces dos veces: Strava y un archivo, o el rodillo grabado por la app
// virtual (MyWhoosh, Zwift) y también por el reloj. Contarla doble inflaría la carga.

/** ¿Son la misma sesión? */
export function esMisma(a: Actividad, b: Actividad): boolean {
  if (a.id === b.id) return true;
  if (diaDeIso(a.inicio) !== diaDeIso(b.inicio)) return false;
  const dt = Math.abs(Date.parse(a.inicio) - Date.parse(b.inicio));
  const dd = Math.abs(a.distanciaM - b.distanciaM);
  const largo = Math.max(a.distanciaM, b.distanciaM);
  const dur = Math.abs(a.duracionS - b.duracionS) / Math.max(a.duracionS, b.duracionS);
  // Misma hora de inicio (±3 min) y misma distancia (±3 %).
  if (dt < 180_000 && dd <= Math.max(150, largo * 0.03)) return true;
  if (a.deporte !== b.deporte) return false;
  // Rodillo grabado dos veces: misma hora y duración, una de las dos sin distancia.
  if (dt < 180_000 && dur <= 0.06 && (a.distanciaM === 0 || b.distanciaM === 0)) return true;
  // La misma actividad subida dos veces: idéntica en largo y duración, hasta 15 min de diferencia.
  return dt < 900_000 && largo > 0 && dd <= largo * 0.005 && dur <= 0.01;
}

/** Junta dos copias quedándose con la más completa (la que trae distancia, pulso o mitades). */
export function fusionar(viejo: Actividad, nuevo: Actividad): Actividad {
  const base = viejo.distanciaM === 0 && nuevo.distanciaM > 0 ? nuevo : viejo;
  const otro = base === viejo ? nuevo : viejo;
  return {
    ...base,
    fcMedia: base.fcMedia ?? otro.fcMedia,
    fcMax: base.fcMax ?? otro.fcMax,
    desnivelM: base.desnivelM ?? otro.desnivelM,
    mitades: base.mitades ?? otro.mitades,
  };
}

/** Suma `nuevas` a `lista` sin repetir. Devuelve la lista ordenada y cuántas eran repetidas. */
export function sumarSinRepetir(
  lista: Actividad[],
  nuevas: Actividad[],
): { lista: Actividad[]; agregadas: number; repetidas: number } {
  const out = [...lista];
  let agregadas = 0;
  let repetidas = 0;
  for (const a of nuevas) {
    const i = out.findIndex((b) => esMisma(b, a));
    if (i >= 0) {
      out[i] = fusionar(out[i]!, a);
      repetidas++;
    } else {
      out.push(a);
      agregadas++;
    }
  }
  out.sort((x, y) => x.inicio.localeCompare(y.inicio));
  return { lista: out, agregadas, repetidas };
}

/** Limpia una lista que ya traía copias (por ejemplo, lo guardado antes de esta regla). */
export function quitarDuplicados(lista: Actividad[]): Actividad[] {
  return sumarSinRepetir([], lista).lista;
}
