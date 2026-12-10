import { nombreDia, sumarDias, type Dia } from "@/lib/entreno/fechas";
import { formatoMinutos } from "@/lib/entreno/formato";
import { DISTANCIAS, type TipoSesion } from "@/lib/entreno/tipos";
import type { Cuento } from "./cuento";

// "Tu semana se reorganiza" (elegida el 2026-12-10). Pasa algo, se tacha lo que no fue y Umbral
// reorganiza la semana y el mes perdiendo lo mínimo. Las 4 semanas salen del plan real del atleta
// de ejemplo; los días que cambian en cada caso son un ejemplo armado con las reglas del motor:
// lo fuerte se mueve y no se amontona, nunca dos días fuertes seguidos, la vuelta es gradual.

export type Ses = { tipo: TipoSesion; km: number };
export type Cambio = (Ses & { por: string }) | { x: string };

export type Caso = {
  nombre: string;
  cuando: string;
  que: string;
  /** Índice del día de hoy (0 = lunes de esta semana). */
  hoy: number;
  /** Días que el hecho golpea directo: se tachan primero. */
  golpe: number[];
  cambios: Record<number, Cambio>;
  notas: string[];
  calma: string;
  resumen: string;
  meta: string;
};

export const NOMBRE: Record<TipoSesion, string> = {
  suave: "Trote suave",
  rectas: "Suave con rectas",
  largo: "Fondo largo",
  ritmo: "Ritmo de maratón",
  umbral: "Umbral",
  series: "Series",
  carrera: "Carrera",
  descanso: "Descanso",
};

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];
const MES_CORTO = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sept",
  "oct",
  "nov",
  "dic",
];

export const numero = (n: number) =>
  n.toLocaleString("es-CL", { maximumFractionDigits: 1, minimumFractionDigits: 0 });
const mayus = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const dia = (d: Dia) => Number(d.slice(8));
const mes = (d: Dia) => Number(d.slice(5, 7)) - 1;

function rangoSemana(lunes: Dia): string {
  const dom = sumarDias(lunes, 6);
  return mes(lunes) === mes(dom)
    ? `${dia(lunes)} al ${dia(dom)} ${MES_CORTO[mes(dom)]}`
    : `${dia(lunes)} ${MES_CORTO[mes(lunes)]} al ${dia(dom)} ${MES_CORTO[mes(dom)]}`;
}

export function crearReorganiza(c: Cuento) {
  const lunes = sumarDias(c.hoy, -1);
  const fecha = (i: number) => sumarDias(lunes, i);
  const etiqueta = (i: number) => `${mayus(nombreDia(i))} ${dia(fecha(i))}`;

  // 4 semanas del plan original, día por día.
  const plan: Ses[] = [];
  for (let k = 0; k < 4; k++) {
    const s = c.semanas[c.iSemanaHoy + k];
    for (let d = 0; d < 7; d++) {
      const x = s?.sesiones.find((y) => y.dia === d);
      plan.push(x ? { tipo: x.tipo, km: x.km } : { tipo: "descanso", km: 0 });
    }
  }
  const semanas = [0, 1, 2, 3].map((k) => rangoSemana(fecha(k * 7)));

  const meta = c.objetivo.fecha;
  const carrera = DISTANCIAS[c.objetivo.distancia].nombre;
  const enMeta = `${dia(meta)} de ${MESES[mes(meta)]}`;
  const m = c.mananas;
  const sueno = formatoMinutos((m.hoy.sueno ?? m.suenoNormal) * 3600);

  const kmDe = (cambios: Record<number, Cambio>, k: number, nuevo: boolean) => {
    let t = 0;
    for (let i = k * 7; i < k * 7 + 7; i++) {
      const ca = cambios[i];
      t += nuevo && ca ? ("x" in ca ? 0 : ca.km) : plan[i]!.km;
    }
    return t;
  };
  const cuantos = (cambios: Record<number, Cambio>, k: number) =>
    Object.entries(cambios).filter(([i, ca]) => Math.floor(Number(i) / 7) === k && !("x" in ca))
      .length;
  const perdida = (cambios: Record<number, Cambio>) => {
    let a = 0;
    let b = 0;
    for (let k = 0; k < 4; k++) {
      a += kmDe(cambios, k, false);
      b += kmDe(cambios, k, true);
    }
    return `Tu mes pierde solo ${numero(a - b)} km de ${numero(a)}.`;
  };

  const tarde: Record<number, Cambio> = {
    1: { x: "No entrenaste" },
    2: { tipo: "umbral", km: 9, por: "Lo importante pasa a mañana." },
    3: { tipo: "suave", km: 8, por: "Nunca dos días fuertes seguidos." },
    5: { tipo: "suave", km: 8, por: "Sumas un poco, sin forzar." },
    8: { tipo: "series", km: plan[10]!.km, por: "Las series vuelven primero." },
    10: { tipo: "umbral", km: plan[8]!.km, por: "El umbral pasa al jueves." },
  };
  const mal: Record<number, Cambio> = {
    1: { tipo: "suave", km: c.hoyDia.kmAhora, por: "Hoy suave: tu cuerpo pide descanso." },
    3: { tipo: "umbral", km: plan[1]!.km, por: "Lo fuerte, el jueves, ya recuperado." },
    5: { tipo: "suave", km: plan[5]!.km + 0.5, por: "Sumas medio kilómetro." },
    8: { tipo: "series", km: plan[10]!.km, por: "Las series vuelven primero." },
    10: { tipo: "umbral", km: plan[8]!.km, por: "El umbral pasa al jueves." },
  };
  const enfermo: Record<number, Cambio> = {
    1: { x: "Enfermo" },
    2: { x: "Enfermo" },
    3: { x: "Enfermo" },
    5: { tipo: "suave", km: 5, por: "Vuelves de a poco." },
    6: { tipo: "suave", km: 8, por: "El fondo largo espera una semana." },
    8: { tipo: "rectas", km: 7, por: "Vuelves sin series." },
    9: { tipo: "suave", km: 6, por: "" },
    10: { tipo: "umbral", km: 8, por: "Lo fuerte vuelve más corto." },
    12: { tipo: "suave", km: 6, por: "" },
    13: { tipo: "largo", km: 13, por: "El fondo vuelve más corto." },
    15: { tipo: "umbral", km: 9, por: "" },
    17: { tipo: "series", km: 10, por: "Vuelven las series." },
    20: { tipo: "largo", km: 15, por: "" },
  };

  const casos: Caso[] = [
    {
      nombre: "Llegué tarde",
      cuando: `${mayus(nombreDia(1, true))} ${dia(fecha(1))} · 21:10`,
      que: "Llegaste tarde y no alcanzaste a entrenar.",
      hoy: 1,
      golpe: [1],
      cambios: tarde,
      notas: ["", `Las series vuelven el martes ${dia(fecha(8))}`, "", ""],
      calma: "No te preocupes.",
      resumen: `Movimos ${cuantos(tarde, 0)} días de esta semana y ${cuantos(tarde, 1)} de la próxima. ${perdida(tarde)}`,
      meta: `Tu ${carrera.toLowerCase()} sigue igual: ${enMeta}.`,
    },
    {
      nombre: "Amanecí mal",
      cuando: `${mayus(nombreDia(1, true))} ${dia(fecha(1))} · 7:05`,
      que: `Dormiste ${sueno} y tu pulso amaneció en ${m.hoy.fcReposo ?? m.pulsoNormal} (lo normal es ${m.pulsoNormal}).`,
      hoy: 1,
      golpe: [1],
      cambios: mal,
      notas: ["", `Las series pasan al martes ${dia(fecha(8))}`, "", ""],
      calma: "Tranquilo.",
      resumen: `Cambiamos ${cuantos(mal, 0)} días de esta semana y ${cuantos(mal, 1)} de la próxima. ${perdida(mal)}`,
      meta: `Tu ${carrera.toLowerCase()} sigue igual: ${enMeta}.`,
    },
    {
      nombre: "Me enfermé",
      cuando: `${mayus(nombreDia(4, true))} ${dia(fecha(4))}`,
      que: "Estuviste con fiebre de martes a jueves y no entrenaste.",
      hoy: 4,
      golpe: [1, 2, 3],
      cambios: enfermo,
      notas: ["", "Vuelves de a poco, sin series", "Ya descansaste: pasa a semana normal", ""],
      calma: "Primero, mejórate.",
      resumen: "Reorganizamos tus próximas 2 semanas para que vuelvas sin lesionarte.",
      meta: `Tu ${carrera.toLowerCase()} sigue en pie: ${enMeta}.`,
    },
  ];

  return { plan, semanas, casos, etiqueta, kmDe };
}

export type Reorganiza = ReturnType<typeof crearReorganiza>;
