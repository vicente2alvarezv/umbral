"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import type { Estado } from "@/lib/almacen";
import { borrarActividad } from "@/lib/almacen";
import { estimarVdot, type Analisis } from "@/lib/entreno/ajustes";
import { comentarActividad, perfilAtleta } from "@/lib/entreno/atleta";
import { cargaDe, desacople } from "@/lib/entreno/carga";
import { fechaCorta, hoyLocal } from "@/lib/entreno/fechas";
import { ritmosDeVdot } from "@/lib/entreno/vdot";
import { formatoKm, formatoMinutos, formatoNumero, formatoRitmo } from "@/lib/entreno/formato";
import { pulsoBase, zonaDe, zonasDePulso } from "@/lib/entreno/zonas";
import { Zona } from "./piezas";

const FUENTE = { strava: "Strava", archivo: "Archivo", ejemplo: "Ejemplo" };
const DEPORTE = {
  carrera: "Carrera",
  bici: "Bicicleta",
  natacion: "Natación",
  fuerza: "Fuerza",
  otro: "Otro",
};

export function ListaActividades({
  estado,
  analisis: a,
}: {
  estado: Estado;
  analisis: Analisis | null;
}) {
  // Sin plan igual se analizan: pulso estimado y forma sacada de las mismas actividades.
  const pulso = a?.pulso ?? pulsoBase(estado.perfil, estado.actividades, estado.chequeos);
  const zonas = zonasDePulso(pulso);
  const vdot = a?.plan.vdot ?? estimarVdot(estado.actividades, pulso, hoyLocal()) ?? 40;
  const velUmbral = 1000 / (a?.plan.ritmos.umbral ?? ritmosDeVdot(vdot).umbral);
  const lista = [...estado.actividades].sort((x, y) => y.inicio.localeCompare(x.inicio));
  // El mismo análisis de "Mi perfil" sirve para comentar cada actividad.
  const atleta = useMemo(
    () => perfilAtleta(estado.actividades, estado.perfil, estado.chequeos, hoyLocal()),
    [estado],
  );
  const delPlan = new Map(
    (a?.sesiones ?? []).filter((s) => s.actividad).map((s) => [s.actividad!.id, s]),
  );

  if (!lista.length)
    return (
      <div className="tarjeta mx-auto max-w-xl p-6 text-center">
        <h1 className="text-2xl font-semibold">Todavía no hay actividades</h1>
        <p className="mt-3 text-text-muted">
          Conecta Strava o sube los archivos de tu reloj Garmin. Umbral las compara con tu plan y lo
          ajusta.
        </p>
        <Link href="/conectar" className="boton boton-volt mt-6">
          Conectar mis datos
        </Link>
      </div>
    );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="etiqueta">Actividades</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
            Tus actividades
          </h1>
        </div>
        <Link href="/conectar" className="boton boton-borde">
          Sumar actividades
        </Link>
      </header>
      <p className="max-w-2xl text-sm text-text-muted">
        Cada una con un comentario: qué tan dura fue y cómo se compara con tus últimas 6 semanas en
        ese deporte. La carga se mide en puntos (100 = una hora a tope sostenible).
      </p>
      <ul className="space-y-2">
        {lista.slice(0, 150).map((x) => {
          const km = x.distanciaM / 1000;
          const carga = cargaDe(x, pulso, velUmbral, estado.perfil.sexo);
          const des = desacople(x);
          const ses = delPlan.get(x.id);
          const nota = atleta
            ? comentarActividad(x, estado.actividades, atleta, estado.perfil.sexo)
            : null;
          return (
            <li key={x.id} className="tarjeta flex flex-wrap items-center gap-x-5 gap-y-2 p-4">
              <div className="min-w-0 flex-1 basis-56">
                <p className="text-xs text-text-subtle">
                  {fechaCorta(x.inicio.slice(0, 10))} · {DEPORTE[x.deporte]} · {FUENTE[x.fuente]}
                </p>
                <p className="mt-0.5 truncate font-semibold">{x.nombre}</p>
                {ses ? <p className="text-xs text-text-muted">Cumple: {ses.titulo}</p> : null}
              </div>
              {nota ? (
                <p className="order-last basis-full text-sm leading-relaxed text-text-muted">
                  <span className="mr-2 inline-flex h-5 items-center rounded-full bg-surface-2 px-2 text-xs font-semibold text-text">
                    {nota.etiqueta}
                  </span>
                  {nota.texto}
                </p>
              ) : null}
              <dl className="cifra flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
                {km > 0 ? (
                  <div>
                    <dt className="sr-only">Distancia</dt>
                    <dd className="font-semibold">{formatoKm(km)}</dd>
                  </div>
                ) : null}
                <div>
                  <dt className="sr-only">Tiempo</dt>
                  <dd className="text-text-muted">{formatoMinutos(x.duracionS)}</dd>
                </div>
                {x.deporte === "carrera" && km > 0 ? (
                  <div>
                    <dt className="sr-only">Ritmo</dt>
                    <dd className="text-text-muted">{formatoRitmo(x.duracionS / km)}</dd>
                  </div>
                ) : null}
                {x.fcMedia ? (
                  <div className="flex items-center gap-2">
                    <dt className="sr-only">Pulso medio</dt>
                    <dd className="text-text-muted">{x.fcMedia} ppm</dd>
                    <Zona n={zonaDe(x.fcMedia, zonas)} />
                  </div>
                ) : null}
                <div>
                  <dt className="sr-only">Carga</dt>
                  <dd className="text-text-muted">{formatoNumero(carga.puntos)} pts</dd>
                </div>
                {des != null ? (
                  <div>
                    <dt className="sr-only">Desacople</dt>
                    <dd className={des > 5 ? "text-cuidado" : "text-text-muted"}>
                      Despegue {formatoNumero(des, 1)} %
                    </dd>
                  </div>
                ) : null}
              </dl>
              {x.fuente !== "ejemplo" ? (
                <button
                  type="button"
                  onClick={() => {
                    if (
                      confirm(
                        `¿Quitar "${x.nombre}" de Umbral? (En Strava o tu reloj no se borra.)`,
                      )
                    )
                      borrarActividad(x.id);
                  }}
                  className="flex size-10 items-center justify-center rounded-full text-text-subtle hover:bg-surface-2 hover:text-text"
                  aria-label={`Quitar ${x.nombre}`}
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
