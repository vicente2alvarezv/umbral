"use client";

import { useMemo, useSyncExternalStore } from "react";
import { z } from "zod";
import { analizar, type Analisis } from "@/lib/entreno/ajustes";
import { atletaDeEjemplo } from "@/lib/entreno/demo";
import { quitarDuplicados, sumarSinRepetir } from "@/lib/entreno/duplicados";
import { hoyLocal } from "@/lib/entreno/fechas";
import { generarPlan } from "@/lib/entreno/plan";
import {
  actividadSchema,
  chequeoSchema,
  objetivoSchema,
  perfilSchema,
  type Actividad,
  type Chequeo,
  type Objetivo,
  type Perfil,
  type Plan,
} from "@/lib/entreno/tipos";

// Todo lo tuyo vive en este navegador (localStorage): datos de salud, sin cuentas ni servidores.
// Se puede exportar a un archivo y borrar en cualquier momento.

const CLAVE = "umbral:v1";

const guardadoSchema = z.object({
  version: z.literal(1),
  perfil: perfilSchema,
  objetivo: objetivoSchema.nullable(),
  /** El plan se guarda tal como se creó (fecha y VDOT), y se regenera igual al leerlo. */
  plan: z.object({ creado: z.string(), vdot: z.number() }).nullable(),
  actividades: z.array(actividadSchema),
  chequeos: z.array(chequeoSchema),
  stravaSincronizado: z.string().nullable(),
});
export type Guardado = z.infer<typeof guardadoSchema>;

export type Estado = {
  modo: "vacio" | "ejemplo" | "propio";
  perfil: Perfil;
  objetivo: Objetivo | null;
  plan: Plan | null;
  actividades: Actividad[];
  chequeos: Chequeo[];
  stravaSincronizado: string | null;
};

const VACIO: Guardado = {
  version: 1,
  perfil: {},
  objetivo: null,
  plan: null,
  actividades: [],
  chequeos: [],
  stravaSincronizado: null,
};

let guardado: Guardado | null = null;
let verEjemplo = false;
let instantanea: Estado | null = null;
const oyentes = new Set<() => void>();

function leer(): Guardado {
  if (guardado) return guardado;
  try {
    const crudo = localStorage.getItem(CLAVE);
    const p = crudo ? guardadoSchema.safeParse(JSON.parse(crudo)) : null;
    guardado = p?.success ? p.data : VACIO;
  } catch {
    guardado = VACIO;
  }
  try {
    verEjemplo = sessionStorage.getItem("umbral:ejemplo") === "1";
  } catch {
    verEjemplo = false;
  }
  return guardado;
}

function construir(): Estado {
  const g = leer();
  const hoy = hoyLocal();
  if (verEjemplo) {
    const d = atletaDeEjemplo(hoy);
    return { modo: "ejemplo", ...d, stravaSincronizado: null };
  }
  const plan = g.objetivo && g.plan ? generarPlan(g.objetivo, g.plan.creado, g.plan.vdot) : null;
  return {
    modo: g.objetivo ? "propio" : "vacio",
    perfil: g.perfil,
    objetivo: g.objetivo,
    plan,
    // Lo guardado antes de la regla del rodillo puede traer copias: se limpian al leer.
    actividades: quitarDuplicados(g.actividades),
    chequeos: g.chequeos,
    stravaSincronizado: g.stravaSincronizado,
  };
}

function avisar() {
  instantanea = null;
  for (const o of oyentes) o();
}

function escribir(cambio: (g: Guardado) => Guardado) {
  guardado = cambio(leer());
  try {
    localStorage.setItem(CLAVE, JSON.stringify(guardado));
  } catch {
    // Navegador sin espacio o en modo privado estricto: sigue funcionando en memoria.
  }
  avisar();
}

function suscribir(o: () => void) {
  oyentes.add(o);
  const alCambiarOtraPestana = (e: StorageEvent) => {
    if (e.key === CLAVE) {
      guardado = null;
      avisar();
    }
  };
  window.addEventListener("storage", alCambiarOtraPestana);
  return () => {
    oyentes.delete(o);
    window.removeEventListener("storage", alCambiarOtraPestana);
  };
}

function obtener(): Estado {
  if (!instantanea) instantanea = construir();
  return instantanea;
}

/** null mientras el navegador no ha leído los datos (en el servidor no hay localStorage). */
export function useEstado(): Estado | null {
  return useSyncExternalStore(suscribir, obtener, () => null);
}

export function useAnalisis(): { estado: Estado | null; analisis: Analisis | null } {
  const estado = useEstado();
  const analisis = useMemo(() => {
    if (!estado?.plan) return null;
    return analizar({
      plan: estado.plan,
      actividades: estado.actividades,
      chequeos: estado.chequeos,
      perfil: estado.perfil,
      hoy: hoyLocal(),
    });
  }, [estado]);
  return { estado, analisis };
}

// --- Acciones ---

export function activarEjemplo(si: boolean) {
  leer();
  verEjemplo = si;
  try {
    if (si) sessionStorage.setItem("umbral:ejemplo", "1");
    else sessionStorage.removeItem("umbral:ejemplo");
  } catch {
    // sin sessionStorage: queda en memoria
  }
  avisar();
}

export function crearPlan(objetivo: Objetivo, perfil: Perfil) {
  const plan = generarPlan(objetivo, hoyLocal());
  activarEjemplo(false);
  escribir((g) => ({
    ...g,
    objetivo,
    perfil: { ...g.perfil, ...perfil },
    plan: { creado: plan.creado, vdot: plan.vdot },
  }));
}

export function guardarPerfil(perfil: Perfil) {
  escribir((g) => ({ ...g, perfil }));
}

/** Completa el perfil con lo que llega de Strava, sin pisar lo que la persona ya escribió. */
export function completarPerfil(parcial: Perfil) {
  escribir((g) => {
    const p = { ...g.perfil };
    if (!p.nombre && parcial.nombre) p.nombre = parcial.nombre.slice(0, 40);
    if (!p.sexo && parcial.sexo) p.sexo = parcial.sexo;
    return { ...g, perfil: p };
  });
}

/**
 * Suma actividades sin duplicar (ver duplicados.ts): mismo id, misma hora y distancia, o el
 * rodillo grabado dos veces. Si llegan dos copias, queda la más completa.
 */
export function agregarActividades(
  nuevas: Actividad[],
  deStrava = false,
): { agregadas: number; repetidas: number } {
  let agregadas = 0;
  let repetidas = 0;
  escribir((g) => {
    const r = sumarSinRepetir(g.actividades, nuevas);
    agregadas = r.agregadas;
    repetidas = r.repetidas;
    return {
      ...g,
      actividades: r.lista,
      stravaSincronizado: deStrava ? new Date().toISOString() : g.stravaSincronizado,
    };
  });
  return { agregadas, repetidas };
}

export function borrarActividad(id: string) {
  escribir((g) => ({ ...g, actividades: g.actividades.filter((a) => a.id !== id) }));
}

export function guardarChequeo(c: Chequeo) {
  escribir((g) => ({
    ...g,
    chequeos: [...g.chequeos.filter((x) => x.fecha !== c.fecha), c].sort((a, b) =>
      a.fecha.localeCompare(b.fecha),
    ),
  }));
}

export function borrarTodo() {
  escribir(() => VACIO);
}

export function exportarDatos(): string {
  return JSON.stringify(leer(), null, 2);
}

export function importarDatos(texto: string): boolean {
  try {
    const p = guardadoSchema.safeParse(JSON.parse(texto));
    if (!p.success) return false;
    escribir(() => p.data);
    return true;
  } catch {
    return false;
  }
}
