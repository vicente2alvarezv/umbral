import { diasEntre, sumarDias, diaSemana, type Dia } from "./fechas";
import { generarPlan } from "./plan";
import type { Actividad, Chequeo, Objetivo, Perfil, Plan } from "./tipos";
import { costoVo2, ritmoAFraccion } from "./vdot";

// Atleta de ejemplo: datos inventados, generados siempre igual (semilla fija) y relativos a hoy,
// para mostrar cómo trabaja el entrenador sin conectar nada. En pantalla se marca como ejemplo.

function azar(semilla: number) {
  let a = semilla | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type DatosAtleta = {
  perfil: Perfil;
  objetivo: Objetivo;
  plan: Plan;
  actividades: Actividad[];
  chequeos: Chequeo[];
};

/** Forma "real" del atleta de ejemplo: algo mejor que la que usó para crear el plan. */
const VDOT_REAL = 44.2;

export function atletaDeEjemplo(hoy: Dia): DatosAtleta {
  const r = azar(7);
  const perfil: Perfil = { nombre: "Atleta de ejemplo", edad: 38, fcMax: 186, fcReposo: 50 };
  // Maratón en ~15 semanas, un domingo; el plan partió hace 9 semanas (ya hay sesiones fuertes).
  const domingo = sumarDias(hoy, 98 + (6 - diaSemana(hoy)));
  const creado = sumarDias(hoy, -63);
  const objetivo: Objetivo = {
    distancia: "42k",
    fecha: domingo,
    nombreCarrera: "Maratón (ejemplo)",
    marca: { distanciaM: 10000, tiempoS: 48 * 60 + 30 },
    kmSemana: 32,
    diasPorSemana: 5,
    diaLargo: 6,
  };
  const plan = generarPlan(objetivo, creado);

  const fcDe = (segPorKm: number, extra = 0) => {
    const reserva = (costoVo2(60_000 / segPorKm) - 3.5) / (VDOT_REAL - 3.5);
    return Math.round(
      perfil.fcReposo! + reserva * (perfil.fcMax! - perfil.fcReposo!) + extra + (r() - 0.5) * 4,
    );
  };
  const actividades: Actividad[] = [];
  const agregar = (
    dia: Dia,
    km: number,
    ritmo: number,
    nombre: string,
    extraFc = 0,
    hora = "07:10:00",
  ) => {
    const fc = fcDe(ritmo, extraFc);
    const duracionS = Math.round(km * ritmo);
    actividades.push({
      id: `ej-${dia}-${actividades.length}`,
      fuente: "ejemplo",
      inicio: `${dia}T${hora}`,
      deporte: "carrera",
      nombre,
      distanciaM: Math.round(km * 1000),
      duracionS,
      desnivelM: Math.round(km * (4 + r() * 8)),
      fcMedia: fc,
      fcMax: Math.min(perfil.fcMax!, fc + 12 + Math.round(r() * 10)),
      mitades:
        km >= 12
          ? {
              vel1: 1000 / ritmo,
              vel2: (1000 / ritmo) * (0.99 + r() * 0.01),
              fc1: fc - 2,
              fc2: fc + 2 + Math.round(r() * 3),
            }
          : undefined,
    });
  };

  // Cuatro semanas antes del plan: trotes sueltos.
  for (let d = sumarDias(creado, -28); diasEntre(d, creado) > 0; d = sumarDias(d, 1)) {
    const ds = diaSemana(d);
    if (ds === 1 || ds === 3 || ds === 5 || ds === 6) {
      const km = ds === 6 ? 12 + r() * 2 : 6 + r() * 3;
      agregar(
        d,
        Math.round(km * 10) / 10,
        ritmoAFraccion(VDOT_REAL, 0.65) + r() * 15,
        ds === 6 ? "Fondo" : "Trote",
      );
    }
  }

  // Desde que existe el plan: lo cumple casi todo, pero se salta la sesión clave más reciente.
  const pasadas = plan.semanas
    .flatMap((s) => s.sesiones)
    .filter((s) => diasEntre(s.fecha, hoy) > 0 && diasEntre(creado, s.fecha) >= 0);
  const saltada = [...pasadas].reverse().find((s) => s.clave && s.tipo !== "largo");
  for (const s of pasadas) {
    if (s === saltada || s.tipo === "descanso") continue;
    if (!s.clave && r() < 0.08) continue;
    const km = Math.round(s.km * (0.95 + r() * 0.1) * 10) / 10;
    const suave = ritmoAFraccion(VDOT_REAL, 0.655) + r() * 12;
    if (s.tipo === "suave" || s.tipo === "rectas") agregar(s.fecha, km, suave, s.titulo);
    else if (s.tipo === "largo") agregar(s.fecha, km, suave - 4, s.titulo, 0, "08:00:00");
    else {
      const objetivoRitmo = s.ritmo ? (s.ritmo.min + s.ritmo.max) / 2 : suave;
      const medio = suave * 0.55 + objetivoRitmo * 0.45;
      agregar(s.fecha, km, medio, s.titulo, 5, "19:00:00");
    }
  }

  // Registros de la mañana: normales, salvo hoy (durmió poco y el pulso subió).
  const chequeos: Chequeo[] = [];
  for (let d = sumarDias(hoy, -34); diasEntre(d, hoy) >= 0; d = sumarDias(d, 1)) {
    if (d === hoy) {
      chequeos.push({ fecha: d, fcReposo: 56, vfc: 57, sueno: 5.8, energia: 3, dolor: 0 });
      continue;
    }
    if (r() < 0.15) continue;
    chequeos.push({
      fecha: d,
      fcReposo: Math.round(49 + r() * 4),
      vfc: Math.round(Math.exp(Math.log(64) + (r() - 0.5) * 0.5)),
      sueno: Math.round((6.6 + r() * 1.4) * 10) / 10,
      energia: 3 + Math.round(r() * 2),
      dolor: r() < 0.1 ? 1 : 0,
    });
  }
  return { perfil, objetivo, plan, actividades, chequeos };
}
