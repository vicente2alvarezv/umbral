// Fechas como texto "AAAA-MM-DD", siempre en UTC por dentro: así un cambio de horario
// o de zona horaria no corre un entrenamiento al día siguiente.

export type Dia = string; // "2026-12-09"

const MS_DIA = 86_400_000;

export function aMs(dia: Dia): number {
  const [a, m, d] = dia.split("-").map(Number);
  return Date.UTC(a!, m! - 1, d!);
}

export function deMs(ms: number): Dia {
  return new Date(ms).toISOString().slice(0, 10);
}

export function sumarDias(dia: Dia, n: number): Dia {
  return deMs(aMs(dia) + n * MS_DIA);
}

export function diasEntre(desde: Dia, hasta: Dia): number {
  return Math.round((aMs(hasta) - aMs(desde)) / MS_DIA);
}

/** 0 = lunes … 6 = domingo (la semana de entrenamiento parte el lunes). */
export function diaSemana(dia: Dia): number {
  return (new Date(aMs(dia)).getUTCDay() + 6) % 7;
}

export function lunesDe(dia: Dia): Dia {
  return sumarDias(dia, -diaSemana(dia));
}

/** El día local de la persona (no el de UTC): a las 22:00 en Chile sigue siendo hoy. */
export function hoyLocal(ahora: Date = new Date()): Dia {
  const a = ahora.getFullYear();
  const m = String(ahora.getMonth() + 1).padStart(2, "0");
  const d = String(ahora.getDate()).padStart(2, "0");
  return `${a}-${m}-${d}`;
}

/** Día local de una fecha y hora ISO de una actividad. */
export function diaDeIso(iso: string): Dia {
  // Strava y los archivos traen la hora local de inicio; si viene sin zona, ya es local.
  return iso.slice(0, 10);
}

const DIAS_CORTOS = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];
const DIAS_LARGOS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sept", "oct", "nov", "dic"];

export function nombreDia(i: number, largo = false): string {
  return (largo ? DIAS_LARGOS : DIAS_CORTOS)[((i % 7) + 7) % 7]!;
}

/** "mar 9 dic" */
export function fechaCorta(dia: Dia): string {
  const ms = aMs(dia);
  const f = new Date(ms);
  return `${DIAS_CORTOS[diaSemana(dia)]} ${f.getUTCDate()} ${MESES[f.getUTCMonth()]}`;
}

/** "9 dic 2026" */
export function fechaLarga(dia: Dia): string {
  const f = new Date(aMs(dia));
  return `${f.getUTCDate()} ${MESES[f.getUTCMonth()]} ${f.getUTCFullYear()}`;
}

/** "9 dic" */
export function diaMes(dia: Dia): string {
  const f = new Date(aMs(dia));
  return `${f.getUTCDate()} ${MESES[f.getUTCMonth()]}`;
}
