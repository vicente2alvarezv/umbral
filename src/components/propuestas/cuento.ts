"use client";

import { useMemo } from "react";
import { analizar } from "@/lib/entreno/ajustes";
import { atletaDeEjemplo } from "@/lib/entreno/demo";
import { diasEntre, diaSemana, hoyLocal, lunesDe, sumarDias, type Dia } from "@/lib/entreno/fechas";
import { DISTANCIAS, type Sesion, type TipoSesion } from "@/lib/entreno/tipos";
import { predecirTiempo, velocidadParaVo2 } from "@/lib/entreno/vdot";

// Todo lo que cuentan las propuestas sale de aquí: el motor real corriendo sobre el atleta de
// ejemplo, contado desde el martes de esta semana (el día de su sesión de umbral).

export type DiaSemana = {
  dia: Dia;
  /** 0 = lunes … 6 = domingo */
  i: number;
  tipo: TipoSesion;
  km: number;
  titulo: string;
  ritmo?: { min: number; max: number };
  /** Lo que quedó después del ajuste. */
  tipoAhora: TipoSesion;
  kmAhora: number;
  ritmoAhora?: { min: number; max: number };
};

export type Rodaje = {
  dia: Dia;
  km: number;
  pulso: number;
  ritmo: number;
  /** Ritmo que el plan esperaba con ese pulso (s/km). */
  esperado: number;
};

export const NOMBRE_CORTO: Record<TipoSesion, string> = {
  suave: "Suave",
  rectas: "Suave",
  largo: "Fondo",
  ritmo: "Ritmo",
  umbral: "Umbral",
  series: "Series",
  carrera: "Carrera",
  descanso: "Descanso",
};

const media = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length);

export function crearCuento(hoyReal: Dia = hoyLocal()) {
  const hoy = sumarDias(lunesDe(hoyReal), 1);
  const datos = atletaDeEjemplo(hoy);
  const a = analizar({ ...datos, hoy });
  const original = datos.plan;
  const lunes = lunesDe(hoy);

  const sesionDe = (lista: Sesion[], dia: Dia) => lista.find((s) => s.fecha === dia);
  const orig = original.semanas.flatMap((s) => s.sesiones);
  const semana: DiaSemana[] = Array.from({ length: 7 }, (_, i) => {
    const dia = sumarDias(lunes, i);
    const o = sesionDe(orig, dia);
    const v = a.sesiones.find((s) => s.fecha === dia);
    return {
      dia,
      i,
      tipo: o?.tipo ?? "descanso",
      km: o?.km ?? 0,
      titulo: o?.titulo ?? "Descanso",
      ritmo: o?.ritmo,
      tipoAhora: v?.tipo ?? "descanso",
      kmAhora: v?.km ?? 0,
      ritmoAhora: v?.ritmo,
    };
  });
  const hoyDia = semana[diaSemana(hoy)]!;
  const quitados = Math.max(0, hoyDia.km - hoyDia.kmAhora);
  const proximaFuerte = semana.find(
    (d) => d.i > hoyDia.i && (d.tipo === "series" || d.tipo === "umbral" || d.tipo === "ritmo"),
  );

  // Las mañanas: hoy contra las 4 semanas anteriores (lo mismo que usa el motor).
  const chequeoHoy = datos.chequeos.find((c) => c.fecha === hoy)!;
  const previos = datos.chequeos.filter((c) => {
    const d = diasEntre(c.fecha, hoy);
    return d > 0 && d <= 28;
  });
  const pulsos = previos.map((c) => c.fcReposo).filter((x): x is number => x != null);
  const vfcs = previos.map((c) => c.vfc).filter((x): x is number => x != null);
  const suenos = previos.map((c) => c.sueno).filter((x): x is number => x != null);
  const logs = vfcs.map(Math.log);
  const mLog = media(logs);
  const sdLog = Math.sqrt(
    logs.reduce((s, x) => s + (x - mLog) ** 2, 0) / Math.max(1, logs.length - 1),
  );
  const mananas = {
    hoy: chequeoHoy,
    pulsos,
    vfcs,
    suenos,
    pulsoNormal: Math.round(media(pulsos)),
    /** Desde cuánto el motor lo cuenta como alto (4 sobre tu promedio). */
    pulsoAlerta: Math.round(media(pulsos)) + 4,
    vfcNormal: Math.round(Math.exp(mLog)),
    /** Bajo esto el motor la cuenta como baja (0,75 desviaciones bajo tu promedio). */
    vfcAlerta: Math.round(Math.exp(mLog - 0.75 * Math.max(0.05, sdLog))),
    suenoNormal: Math.round(media(suenos) * 10) / 10,
    suenoAlerta: 6.5,
    senales: a.disposicion.senales.filter((s) => s.peso < 0).map((s) => s.texto),
    nivel: a.disposicion.nivel,
  };

  // La temporada: km planeados y corridos por semana.
  const iSemanaHoy = original.semanas.findIndex(
    (s) => diasEntre(s.inicio, hoy) >= 0 && diasEntre(s.inicio, hoy) < 7,
  );
  const semanas = original.semanas.map((s, i) => {
    const hecho = datos.actividades
      .filter((x) => {
        const d = diasEntre(s.inicio, x.inicio.slice(0, 10));
        return d >= 0 && d < 7 && diasEntre(x.inicio.slice(0, 10), hoy) > 0;
      })
      .reduce((t, x) => t + x.distanciaM / 1000, 0);
    return {
      n: s.n,
      fase: s.fase,
      descarga: s.descarga,
      km: s.km,
      sesiones: s.sesiones
        .filter((x) => x.km > 0)
        .map((x) => ({ tipo: x.tipo, km: x.km, dia: diaSemana(x.fecha) })),
      hecho: i < iSemanaHoy ? Math.round(hecho * 10) / 10 : 0,
    };
  });

  // Rodajes suaves recientes: qué ritmo esperaba el plan con ese pulso y qué hizo.
  const { fcReposo, fcMax } = a.pulso;
  const esperadoCon = (pulso: number) => {
    const reserva = (pulso - fcReposo) / (fcMax - fcReposo);
    const vo2 = 3.5 + reserva * (original.vdot - 3.5);
    return 60_000 / velocidadParaVo2(vo2);
  };
  const rodajes: Rodaje[] = datos.actividades
    .filter((x) => {
      const d = diasEntre(x.inicio.slice(0, 10), hoy);
      return d > 0 && d <= 21 && x.fcMedia && x.distanciaM > 0;
    })
    .map((x) => ({
      dia: x.inicio.slice(0, 10),
      km: x.distanciaM / 1000,
      pulso: x.fcMedia!,
      ritmo: x.duracionS / (x.distanciaM / 1000),
      esperado: esperadoCon(x.fcMedia!),
    }))
    .filter((r) => r.ritmo > original.ritmos.suave.min - 20)
    .slice(-5);

  const metros = DISTANCIAS[original.objetivo.distancia].metros;
  return {
    hoy,
    perfil: datos.perfil,
    objetivo: original.objetivo,
    semana,
    hoyDia,
    quitados,
    proximaFuerte,
    mananas,
    semanas,
    iSemanaHoy,
    totalKm: original.semanas.reduce((t, s) => t + s.km, 0),
    semanaPasada: a.semanaPasada,
    saltada: a.ajustes.find((x) => x.id === "saltadas"),
    ritmosAntes: original.ritmos,
    ritmosAhora: a.plan.ritmos,
    vdotAntes: original.vdot,
    vdotAhora: a.vdotEstimado,
    rodajes,
    carreraAntes: predecirTiempo(original.vdot, metros),
    carreraAhora: a.prediccion,
    semanasHechas: iSemanaHoy,
  };
}

export type Cuento = ReturnType<typeof crearCuento>;

export function useCuento(): Cuento {
  return useMemo(() => crearCuento(), []);
}
