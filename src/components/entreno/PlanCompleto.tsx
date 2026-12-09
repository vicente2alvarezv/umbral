"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import type { Analisis } from "@/lib/entreno/ajustes";
import { diaMes, diasEntre, fechaLarga, hoyLocal, sumarDias } from "@/lib/entreno/fechas";
import { formatoDuracion, formatoKm } from "@/lib/entreno/formato";
import { NOMBRE_FASE, PARA_QUE_FASE } from "@/lib/entreno/plan";
import { DISTANCIAS, FASES } from "@/lib/entreno/tipos";
import { COLOR_TIPO, NOMBRE_TIPO } from "./piezas";
import { TarjetaSesion } from "./TarjetaSesion";

export function PlanCompleto({ analisis: a }: { analisis: Analisis }) {
  const hoy = hoyLocal();
  const actual = a.plan.semanas.findIndex(
    (s) => diasEntre(s.inicio, hoy) >= 0 && diasEntre(s.inicio, hoy) < 7,
  );
  const [abierta, setAbierta] = useState<number | null>(actual >= 0 ? actual : 0);
  const max = Math.max(...a.plan.semanas.map((s) => s.km));
  const obj = a.plan.objetivo;

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="etiqueta">Tu plan</p>
        <h1 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
          {obj.nombreCarrera || DISTANCIAS[obj.distancia].nombre} · {fechaLarga(obj.fecha)}
        </h1>
        <p className="max-w-2xl text-text-muted">
          {a.plan.semanas.length} semanas en cuatro fases. El volumen sube como máximo 8 % por
          semana y cada cuarta semana baja para asimilar. Tu forma actual predice{" "}
          <strong className="cifra text-text">{formatoDuracion(a.prediccion)}</strong>.
        </p>
      </header>

      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-text-muted" aria-label="Fases">
        {FASES.map((f) => (
          <li key={f} title={PARA_QUE_FASE[f]}>
            <strong className="font-semibold text-text">{NOMBRE_FASE[f]}:</strong>{" "}
            {PARA_QUE_FASE[f]}
          </li>
        ))}
      </ul>

      <ol className="space-y-2">
        {a.plan.semanas.map((s, i) => {
          const sesiones = a.sesiones.filter(
            (x) => diasEntre(s.inicio, x.fecha) >= 0 && diasEntre(s.inicio, x.fecha) < 7,
          );
          const km = sesiones.reduce((t, x) => t + x.km, 0);
          const hechos = sesiones.reduce(
            (t, x) => t + (x.actividad ? x.actividad.distanciaM / 1000 : 0),
            0,
          );
          const esActual = i === actual;
          const pasada = diasEntre(sumarDias(s.inicio, 6), hoy) > 0;
          const abiertaEsta = abierta === i;
          return (
            <li
              key={s.inicio}
              className={`tarjeta overflow-hidden ${esActual ? "ring-1 ring-volt/60" : ""}`}
            >
              <button
                type="button"
                className="flex w-full items-center gap-3 px-4 py-3 text-left sm:gap-4"
                aria-expanded={abiertaEsta}
                onClick={() => setAbierta(abiertaEsta ? null : i)}
              >
                <span className="cifra w-9 shrink-0 text-sm font-semibold text-text-subtle">
                  S{s.n}
                </span>
                <span className="w-24 shrink-0 text-sm sm:w-32">
                  <span className="block font-medium">{diaMes(s.inicio)}</span>
                  <span className="block text-xs text-text-subtle">
                    {NOMBRE_FASE[s.fase]}
                    {s.descarga ? " · descarga" : ""}
                  </span>
                </span>
                <span
                  className="relative h-3 flex-1 overflow-hidden rounded-full bg-surface-2"
                  aria-hidden="true"
                >
                  <span
                    className="absolute inset-y-0 left-0 rounded-full bg-surface-3"
                    style={{ width: `${(km / max) * 100}%` }}
                  />
                  {hechos > 0 ? (
                    <span
                      className="absolute inset-y-0 left-0 rounded-full bg-ok"
                      style={{ width: `${(Math.min(hechos, max) / max) * 100}%` }}
                    />
                  ) : null}
                </span>
                <span className="cifra w-24 shrink-0 text-right text-sm">
                  {pasada || esActual ? `${formatoKm(hechos, 0)} / ` : ""}
                  {formatoKm(km, 0)}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={`size-4 shrink-0 text-text-subtle transition-transform ${abiertaEsta ? "rotate-180" : ""}`}
                />
              </button>
              {!abiertaEsta ? (
                <div className="flex flex-wrap gap-1.5 px-4 pb-3 pl-16" aria-hidden="true">
                  {sesiones.map((x) => (
                    <span
                      key={x.id}
                      className="h-1.5 rounded-full"
                      style={{
                        width: `${Math.max(10, x.km * 2.2)}px`,
                        background: COLOR_TIPO[x.tipo],
                        opacity: x.estado === "saltada" ? 0.3 : 1,
                      }}
                    />
                  ))}
                </div>
              ) : (
                <div className="grid gap-3 border-t border-border p-3 sm:grid-cols-2 sm:p-4">
                  {sesiones.map((x) => (
                    <TarjetaSesion key={x.id} s={x} />
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <ul
        className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-text-muted"
        aria-label="Tipos de sesión"
      >
        {(["suave", "largo", "ritmo", "umbral", "series", "carrera"] as const).map((t) => (
          <li key={t} className="flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full"
              style={{ background: COLOR_TIPO[t] }}
              aria-hidden="true"
            />
            {NOMBRE_TIPO[t]}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-full bg-ok" aria-hidden="true" />
          Kilómetros hechos
        </li>
      </ul>
    </div>
  );
}
