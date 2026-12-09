import { diaSemana, diasEntre, lunesDe, sumarDias, type Dia } from "./fechas";
import { formatoRitmo } from "./formato";
import {
  DISTANCIAS,
  type DistanciaObjetivo,
  type Fase,
  type Objetivo,
  type Plan,
  type Rango,
  type Ritmos,
  type Semana,
  type Sesion,
  type TipoSesion,
} from "./tipos";
import { acotar, predecirTiempo, ritmosDeVdot, vdotDeCarrera, vdotDeRitmoComodo } from "./vdot";

// Generador del plan: periodización clásica en cuatro fases (base, construcción, específico y
// afinamiento), subidas de volumen de hasta 8 % por semana y una semana de descarga cada cuatro.

/** Kilómetros por semana en el punto más alto del plan: mínimo y máximo razonable por distancia. */
const PICO: Record<DistanciaObjetivo, [number, number]> = {
  "5k": [28, 55],
  "10k": [32, 65],
  "21k": [40, 75],
  "42k": [50, 95],
};
/** Tope del fondo largo (km). */
const TOPE_LARGO: Record<DistanciaObjetivo, number> = { "5k": 14, "10k": 17, "21k": 22, "42k": 32 };
/** Semanas de afinamiento antes de la semana de carrera, y cuánto volumen queda en cada una. */
const AFINAMIENTO: Record<DistanciaObjetivo, number[]> = {
  "5k": [],
  "10k": [0.8],
  "21k": [0.75],
  "42k": [0.8, 0.6],
};
const SEMANA_CARRERA: Record<DistanciaObjetivo, number> = {
  "5k": 0.55,
  "10k": 0.5,
  "21k": 0.4,
  "42k": 0.3,
};
export const MAX_SEMANAS = 30;

export function vdotInicial(obj: Objetivo): number {
  if (obj.marca)
    return redondear1(acotar(vdotDeCarrera(obj.marca.distanciaM, obj.marca.tiempoS), 20, 85));
  if (obj.ritmoComodo) return redondear1(acotar(vdotDeRitmoComodo(obj.ritmoComodo), 20, 85));
  // Sin datos: una estimación prudente a partir de los kilómetros que corre hoy.
  return redondear1(acotar(30 + obj.kmSemana * 0.25, 28, 50));
}

function redondear1(x: number) {
  return Math.round(x * 10) / 10;
}
function medioKm(x: number) {
  return Math.max(0, Math.round(x * 2) / 2);
}

/** Ritmo de carrera objetivo (s/km) para la distancia del objetivo. */
export function ritmoDeCarrera(vdot: number, distancia: DistanciaObjetivo): number {
  const m = DISTANCIAS[distancia].metros;
  return Math.round(predecirTiempo(vdot, m) / (m / 1000));
}

/** Volumen semanal de todo el plan. */
export function volumenes(
  obj: Objetivo,
  nSemanas: number,
): { km: number; descarga: boolean; fase: Fase }[] {
  const [minPico, maxPico] = PICO[obj.distancia];
  const actual = Math.max(obj.kmSemana, obj.diasPorSemana * 5, 15);
  const pico = Math.min(
    obj.diasPorSemana * 17,
    Math.max(actual, acotar(obj.kmSemana * 1.35, minPico, maxPico)),
  );
  const afin = AFINAMIENTO[obj.distancia];
  const nAfin = Math.min(afin.length, Math.max(0, nSemanas - 2));
  const nConstruir = Math.max(0, nSemanas - nAfin - 1);
  const out: { km: number; descarga: boolean; fase: Fase }[] = [];
  let nivel = actual;
  const nBase = nConstruir <= 3 ? 0 : Math.max(1, Math.round(nConstruir * 0.35));
  const nConstruccion =
    nConstruir <= 3 ? Math.ceil(nConstruir / 2) : Math.max(1, Math.round(nConstruir * 0.35));
  for (let i = 0; i < nConstruir; i++) {
    const descarga = (i + 1) % 4 === 0 && i < nConstruir - 1;
    if (i > 0 && !descarga) nivel = Math.min(pico, nivel * 1.08);
    const fase: Fase =
      i < nBase ? "base" : i < nBase + nConstruccion ? "construccion" : "especifico";
    out.push({ km: medioKm(descarga ? nivel * 0.75 : nivel), descarga, fase });
  }
  for (let i = 0; i < nAfin; i++)
    out.push({
      km: medioKm(nivel * afin[afin.length - nAfin + i]!),
      descarga: false,
      fase: "afinamiento",
    });
  out.push({
    km: medioKm(nivel * SEMANA_CARRERA[obj.distancia]),
    descarga: false,
    fase: "carrera",
  });
  return out;
}

type Rol = "largo" | "q1" | "q2" | "e";
const DIAS_POR_ROL: Record<number, { o: number; rol: Rol }[]> = {
  3: [
    { o: -5, rol: "q1" },
    { o: -3, rol: "e" },
    { o: 0, rol: "largo" },
  ],
  4: [
    { o: -5, rol: "q1" },
    { o: -3, rol: "q2" },
    { o: -1, rol: "e" },
    { o: 0, rol: "largo" },
  ],
  5: [
    { o: -5, rol: "q1" },
    { o: -4, rol: "e" },
    { o: -3, rol: "q2" },
    { o: -1, rol: "e" },
    { o: 0, rol: "largo" },
  ],
  6: [
    { o: -6, rol: "e" },
    { o: -5, rol: "q1" },
    { o: -4, rol: "e" },
    { o: -3, rol: "q2" },
    { o: -1, rol: "e" },
    { o: 0, rol: "largo" },
  ],
};

function rango(centro: number, mas = 4): Rango {
  return { min: centro - mas, max: centro + mas };
}

type Contexto = {
  obj: Objetivo;
  r: Ritmos;
  ritmoObjetivo: number;
  /** Índice de la semana dentro de su fase (0, 1, 2…), para progresar las sesiones. */
  iFase: number;
  semanaKm: number;
};

function sesionSuave(fecha: Dia, km: number, r: Ritmos, rectas = false): Sesion {
  const tipo: TipoSesion = rectas ? "rectas" : "suave";
  return {
    id: `${fecha}-${tipo}`,
    fecha,
    tipo,
    km: medioKm(km),
    titulo: rectas ? "Suave con rectas" : "Trote suave",
    detalle: rectas
      ? `${fmtKm(km)} suave y al final 6 rectas de 20 segundos, rápidas pero sueltas, caminando entre cada una.`
      : `${fmtKm(km)} a ritmo de conversación. Si te falta el aire para hablar, ve más lento.`,
    ritmo: { ...r.suave },
    zona: 2,
    clave: false,
  };
}

function fmtKm(km: number) {
  return `${medioKm(km).toLocaleString("es-CL")} km`;
}

function sesionUmbral(fecha: Dia, c: Contexto, corta: boolean): Sesion {
  const bloques: [number, number] = corta
    ? [2, 8]
    : ([
        [3, 8],
        [3, 10],
        [2, 15],
        [4, 8],
        [3, 12],
        [1, 25],
      ][Math.min(5, c.iFase)] as [number, number]);
  const [n, min] = bloques;
  const trabajoKm = (n * min * 60) / c.r.umbral;
  const km = medioKm(2 + trabajoKm + (n - 1) * 0.4 + 1.5);
  const que = n === 1 ? `${min} minutos seguidos` : `${n} bloques de ${min} minutos`;
  return {
    id: `${fecha}-umbral`,
    fecha,
    tipo: "umbral",
    km,
    titulo: "Umbral",
    detalle: `Calienta 2 km suave. ${que} a ${formatoRitmo(c.r.umbral)}${n > 1 ? ", con 2 minutos de trote entre cada uno" : ""}. Enfría 1,5 km. Es un esfuerzo "cómodamente duro": podrías decir frases cortas.`,
    ritmo: rango(c.r.umbral, 3),
    zona: 4,
    clave: true,
  };
}

function sesionSeries(fecha: Dia, c: Contexto): Sesion {
  const [n, metros] = ([
    [5, 1000],
    [6, 1000],
    [5, 1200],
    [4, 1600],
    [6, 1000],
  ][Math.min(4, c.iFase)] ?? [5, 1000]) as [number, number];
  const km = medioKm(2 + (n * metros) / 1000 + n * 0.4 + 1.5);
  return {
    id: `${fecha}-series`,
    fecha,
    tipo: "series",
    km,
    titulo: "Series",
    detalle: `Calienta 2 km suave. ${n} × ${metros.toLocaleString("es-CL")} m a ${formatoRitmo(c.r.series)}, con 400 m de trote suave entre cada una. Enfría 1,5 km.`,
    ritmo: rango(c.r.series, 3),
    zona: 5,
    clave: true,
  };
}

function sesionRitmo(fecha: Dia, c: Contexto): Sesion {
  const maraton = c.obj.distancia === "42k";
  const ritmo = maraton ? c.r.maraton : c.r.media;
  const kmRitmo = maraton
    ? [6, 8, 10, 12, 14][Math.min(4, c.iFase)]!
    : [5, 6, 8, 8, 10][Math.min(4, c.iFase)]!;
  const km = medioKm(kmRitmo + 4);
  return {
    id: `${fecha}-ritmo`,
    fecha,
    tipo: "ritmo",
    km,
    titulo: maraton ? "Ritmo de maratón" : "Ritmo de media maratón",
    detalle: `Calienta 2 km suave. ${kmRitmo} km seguidos a ${formatoRitmo(ritmo)}, tu ritmo de carrera. Enfría 2 km. Practica aquí lo que vas a comer y tomar el día de la carrera.`,
    ritmo: rango(ritmo, 4),
    zona: 3,
    clave: true,
  };
}

function sesionLargo(fecha: Dia, km: number, c: Contexto, fase: Fase): Sesion {
  const conFinal =
    fase === "especifico" &&
    (c.obj.distancia === "42k" || c.obj.distancia === "21k") &&
    c.iFase % 2 === 1;
  const ritmo = c.obj.distancia === "42k" ? c.r.maraton : c.r.media;
  const kmFinal = medioKm(Math.min(c.obj.distancia === "42k" ? 12 : 6, km * 0.35));
  return {
    id: `${fecha}-largo`,
    fecha,
    tipo: "largo",
    km: medioKm(km),
    titulo: conFinal ? "Fondo con final a ritmo de carrera" : "Fondo largo",
    detalle: conFinal
      ? `${fmtKm(km)}: los primeros ${fmtKm(km - kmFinal)} suave y los últimos ${fmtKm(kmFinal)} a ${formatoRitmo(ritmo)}. Lleva agua y prueba tu comida de carrera.`
      : `${fmtKm(km)} a ritmo suave (${formatoRitmo(c.r.suave.min)} a ${formatoRitmo(c.r.suave.max)}). Lo importante es el tiempo de pie, no la velocidad.`,
    ritmo: conFinal ? rango(ritmo, 4) : { ...c.r.suave },
    zona: conFinal ? 3 : 2,
    clave: true,
  };
}

function sesionRitmoCorto(fecha: Dia, c: Contexto): Sesion {
  const km = medioKm(2 + 6 + 2 * 0.4 + 1.5);
  return {
    id: `${fecha}-ritmo`,
    fecha,
    tipo: "ritmo",
    km,
    titulo: "Recordatorio de ritmo",
    detalle: `Calienta 2 km. 3 × 2 km a ${formatoRitmo(c.ritmoObjetivo)}, tu ritmo de carrera, con 2 minutos de trote entre cada uno. Enfría 1,5 km. Debe sentirse controlado.`,
    ritmo: rango(c.ritmoObjetivo, 3),
    zona: 3,
    clave: true,
  };
}

function semanaNormal(
  inicio: Dia,
  vol: { km: number; descarga: boolean; fase: Fase },
  c: Contexto,
): Sesion[] {
  const { obj } = c;
  const roles = DIAS_POR_ROL[obj.diasPorSemana]!;
  const fecha = (o: number) => sumarDias(inicio, (obj.diaLargo + o + 7) % 7);
  const sesiones: Sesion[] = [];
  let usados = 0;
  const pendientesSuaves: { fecha: Dia; rectas: boolean }[] = [];

  for (const { o, rol } of roles) {
    const f = fecha(o);
    if (rol === "largo") continue;
    if (rol === "e") {
      pendientesSuaves.push({ fecha: f, rectas: false });
      continue;
    }
    let s: Sesion | null = null;
    if (vol.fase === "base") {
      pendientesSuaves.push({ fecha: f, rectas: rol === "q1" });
      continue;
    }
    if (vol.fase === "afinamiento") {
      if (rol === "q1") s = sesionRitmoCorto(f, c);
      else pendientesSuaves.push({ fecha: f, rectas: true });
    } else if (vol.descarga) {
      if (rol === "q1") s = sesionUmbral(f, c, true);
      else pendientesSuaves.push({ fecha: f, rectas: true });
    } else if (vol.fase === "construccion") {
      s = rol === "q1" ? sesionUmbral(f, c, false) : sesionSeries(f, c);
    } else {
      const corta = obj.distancia === "5k" || obj.distancia === "10k";
      if (corta) s = rol === "q1" ? sesionSeries(f, c) : sesionUmbral(f, c, false);
      else s = rol === "q1" ? sesionUmbral(f, c, false) : sesionRitmo(f, c);
    }
    if (s) {
      sesiones.push(s);
      usados += s.km;
    }
  }

  const parteLargo = vol.fase === "base" ? 0.28 : vol.fase === "afinamiento" ? 0.26 : 0.3;
  const kmLargo = acotar(vol.km * parteLargo, 6, TOPE_LARGO[obj.distancia]);
  sesiones.push(sesionLargo(fecha(0), kmLargo, c, vol.fase));
  usados += medioKm(kmLargo);

  const resto = Math.max(0, vol.km - usados);
  const porSuave = pendientesSuaves.length ? Math.max(4, resto / pendientesSuaves.length) : 0;
  for (const p of pendientesSuaves) sesiones.push(sesionSuave(p.fecha, porSuave, c.r, p.rectas));
  return sesiones.sort((a, b) => a.fecha.localeCompare(b.fecha));
}

function semanaDeCarrera(inicio: Dia, vol: { km: number }, c: Contexto): Sesion[] {
  const fCarrera = c.obj.fecha;
  const dist = DISTANCIAS[c.obj.distancia];
  const sesiones: Sesion[] = [];
  const previas: [number, (f: Dia) => Sesion][] = [
    [-5, (f) => sesionSuave(f, Math.max(5, vol.km * 0.35), c.r, true)],
    [
      -3,
      (f) => ({
        ...sesionSuave(f, Math.max(5, vol.km * 0.3), c.r),
        titulo: "Suave con ritmo de carrera",
        detalle: `Trote suave con 3 tramos de 1 km a ${formatoRitmo(c.ritmoObjetivo)} en el medio. Solo para recordar el ritmo, sin cansarte.`,
      }),
    ],
    [
      -1,
      (f) => ({
        ...sesionSuave(f, 3, c.r),
        titulo: "Soltar piernas",
        detalle: "20 minutos muy suaves y 4 rectas cortas. Prepara tu ropa y tu número hoy.",
      }),
    ],
  ];
  for (const [o, hacer] of previas) {
    const f = sumarDias(fCarrera, o);
    if (diasEntre(inicio, f) >= 0) sesiones.push(hacer(f));
  }
  sesiones.push({
    id: `${fCarrera}-carrera`,
    fecha: fCarrera,
    tipo: "carrera",
    km: Math.round(dist.metros / 100) / 10,
    titulo: c.obj.nombreCarrera || `Tu ${dist.nombre.toLowerCase()}`,
    detalle: `Parte a ${formatoRitmo(c.ritmoObjetivo + 3)} los primeros kilómetros y ajusta después. Hoy se cosecha lo que entrenaste.`,
    ritmo: rango(c.ritmoObjetivo, 3),
    zona: c.obj.distancia === "42k" ? 3 : 4,
    clave: true,
  });
  return sesiones;
}

export function generarPlan(obj: Objetivo, hoy: Dia, vdot = vdotInicial(obj)): Plan {
  const lunesCarrera = lunesDe(obj.fecha);
  let inicio = lunesDe(hoy);
  let n = Math.floor(diasEntre(inicio, lunesCarrera) / 7) + 1;
  if (n > MAX_SEMANAS) {
    inicio = sumarDias(lunesCarrera, -7 * (MAX_SEMANAS - 1));
    n = MAX_SEMANAS;
  }
  if (n < 1) n = 1;
  const r = ritmosDeVdot(vdot);
  const ritmoObjetivo = ritmoDeCarrera(vdot, obj.distancia);
  const vols = volumenes(obj, n);
  const semanas: Semana[] = [];
  const contadorFase = new Map<Fase, number>();
  vols.forEach((vol, i) => {
    const inicioSemana = sumarDias(inicio, i * 7);
    const iFase = contadorFase.get(vol.fase) ?? 0;
    if (!vol.descarga) contadorFase.set(vol.fase, iFase + 1);
    const c: Contexto = { obj, r, ritmoObjetivo, iFase, semanaKm: vol.km };
    const sesiones =
      vol.fase === "carrera"
        ? semanaDeCarrera(inicioSemana, vol, c)
        : semanaNormal(inicioSemana, vol, c);
    semanas.push({
      n: i + 1,
      inicio: inicioSemana,
      fase: vol.fase,
      descarga: vol.descarga,
      km: medioKm(sesiones.reduce((s, x) => s + x.km, 0)),
      sesiones,
    });
  });
  return { creado: hoy, vdot, objetivo: obj, ritmos: r, semanas };
}

export const NOMBRE_FASE: Record<Fase, string> = {
  base: "Base",
  construccion: "Construcción",
  especifico: "Específico",
  afinamiento: "Afinamiento",
  carrera: "Carrera",
};

export const PARA_QUE_FASE: Record<Fase, string> = {
  base: "Sumar kilómetros suaves para que el cuerpo aguante lo que viene.",
  construccion: "Aparecen las sesiones de umbral y series: subir el motor.",
  especifico: "Entrenar al ritmo y la duración de tu carrera.",
  afinamiento: "Bajar el volumen para llegar fresco, sin perder lo ganado.",
  carrera: "Semana de carrera: poco y suave, todo para el día D.",
};

export function sesionesDelDia(plan: Plan, dia: Dia): Sesion[] {
  return plan.semanas.flatMap((s) => s.sesiones).filter((s) => s.fecha === dia);
}

export function semanaDe(plan: Plan, dia: Dia): Semana | undefined {
  return plan.semanas.find((s) => diasEntre(s.inicio, dia) >= 0 && diasEntre(s.inicio, dia) < 7);
}

export { diaSemana };
