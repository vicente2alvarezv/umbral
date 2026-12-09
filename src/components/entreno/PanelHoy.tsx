"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Gauge,
  HeartPulse,
  Moon,
  PersonStanding,
  Sparkles,
  Timer,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { sesionesDeSemana, type Ajuste, type Analisis } from "@/lib/entreno/ajustes";
import {
  diaSemana,
  diasEntre,
  fechaCorta,
  hoyLocal,
  nombreDia,
  sumarDias,
  lunesDe,
} from "@/lib/entreno/fechas";
import { formatoDuracion, formatoKm, formatoNumero, formatoRitmo } from "@/lib/entreno/formato";
import { NOMBRE_FASE, PARA_QUE_FASE, semanaDe } from "@/lib/entreno/plan";
import { DISTANCIAS } from "@/lib/entreno/tipos";
import { zonasDePulso } from "@/lib/entreno/zonas";
import type { Estado } from "@/lib/almacen";
import { FormularioChequeo } from "./Chequeo";
import { GraficoForma } from "./GraficoForma";
import { Cifra, COLOR_TIPO, NOMBRE_TIPO } from "./piezas";
import { TarjetaSesion } from "./TarjetaSesion";

const ICONO_AJUSTE: Record<Ajuste["tipo"], typeof Sparkles> = {
  volumen: Gauge,
  intensidad: HeartPulse,
  ritmos: Timer,
  descanso: Moon,
  aviso: AlertTriangle,
  bien: CheckCircle2,
};

const NIVEL = {
  listo: { clase: "border-ok/30 bg-ok-soft", punto: "bg-ok" },
  suave: { clase: "border-cuidado/30 bg-cuidado-soft", punto: "bg-cuidado" },
  descanso: { clase: "border-alerta/30 bg-alerta-soft", punto: "bg-alerta" },
};

export function PanelHoy({ estado, analisis: a }: { estado: Estado; analisis: Analisis }) {
  const hoy = hoyLocal();
  const [abrirChequeo, setAbrirChequeo] = useState(false);
  const deHoy = a.sesiones.filter((s) => s.fecha === hoy);
  const semana = sesionesDeSemana(a, hoy);
  const sem = semanaDe(a.plan, hoy);
  const obj = a.plan.objetivo;
  const faltan = diasEntre(hoy, obj.fecha);
  const proxima = a.sesiones.find((s) => diasEntre(hoy, s.fecha) > 0 && s.tipo !== "descanso");
  const zonas = zonasDePulso(a.pulso);
  const chequeoHoy = estado.chequeos.find((c) => c.fecha === hoy);
  const nivel = NIVEL[a.disposicion.nivel];
  const lunes = lunesDe(hoy);
  const kmHechos = estado.actividades
    .filter(
      (x) =>
        x.deporte === "carrera" &&
        diasEntre(lunes, x.inicio.slice(0, 10)) >= 0 &&
        diasEntre(x.inicio.slice(0, 10), hoy) >= 0,
    )
    .reduce((t, x) => t + x.distanciaM / 1000, 0);
  const kmSemana = semana.reduce((t, s) => t + s.km, 0);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="etiqueta">{fechaCorta(hoy)}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
            {estado.perfil.nombre && estado.modo !== "ejemplo"
              ? `Hola, ${estado.perfil.nombre}`
              : "Tu día"}
          </h1>
        </div>
        <div className="flex gap-6">
          <Cifra
            etiqueta={
              faltan >= 0 ? `Faltan para tu ${DISTANCIAS[obj.distancia].corto}` : "Tu carrera fue"
            }
            valor={faltan >= 0 ? `${faltan} días` : fechaCorta(obj.fecha)}
          />
          <Cifra etiqueta="Tu forma hoy predice" valor={formatoDuracion(a.prediccion)} />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-6">
          <section aria-labelledby="t-hoy" className="space-y-3">
            <h2 id="t-hoy" className="sr-only">
              Entrenamiento de hoy
            </h2>
            {deHoy.length ? (
              deHoy.map((s) => <TarjetaSesion key={s.id} s={s} destacada />)
            ) : (
              <div className="tarjeta p-5 sm:p-6">
                <p className="etiqueta">Descanso</p>
                <h3 className="mt-2 text-2xl font-semibold tracking-tight">Hoy no toca correr</h3>
                <p className="mt-2 text-text-muted">
                  El descanso es parte del plan: ahí el cuerpo asimila lo que entrenaste.
                  {proxima
                    ? ` Lo próximo: ${proxima.titulo.toLowerCase()}, el ${fechaCorta(proxima.fecha)} (${formatoKm(proxima.km)}).`
                    : ""}
                </p>
              </div>
            )}
          </section>

          <section aria-labelledby="t-ajustes" className="tarjeta p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Sparkles aria-hidden="true" className="size-4 text-volt" />
              <h2 id="t-ajustes" className="font-semibold">
                Lo que tu entrenador ajustó
              </h2>
            </div>
            {a.ajustes.length ? (
              <ul className="mt-4 space-y-4">
                {a.ajustes.map((x) => {
                  const Icono = ICONO_AJUSTE[x.tipo];
                  return (
                    <li key={x.id} className="flex gap-3">
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-2">
                        <Icono
                          aria-hidden="true"
                          className={`size-4 ${x.tipo === "bien" ? "text-ok" : x.tipo === "aviso" ? "text-cuidado" : "text-volt"}`}
                        />
                      </span>
                      <div className="min-w-0 space-y-1">
                        <p className="font-semibold">{x.titulo}</p>
                        <p className="text-sm leading-relaxed text-text-muted">{x.porque}</p>
                        {x.cambio ? (
                          <p className="text-sm font-medium text-text">{x.cambio}</p>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-text-muted">
                Nada que ajustar por ahora: sigue el plan. Cada vez que sumes actividades o
                registres cómo amaneciste, Umbral vuelve a revisar.
              </p>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section
            aria-labelledby="t-disp"
            className={`rounded-[1.25rem] border p-5 sm:p-6 ${nivel.clase}`}
          >
            <div className="flex items-center gap-2">
              <span className={`size-2.5 rounded-full ${nivel.punto}`} aria-hidden="true" />
              <h2 id="t-disp" className="font-semibold">
                {a.disposicion.titulo}
              </h2>
            </div>
            {a.disposicion.senales.length ? (
              <ul className="mt-3 space-y-1.5 text-sm">
                {a.disposicion.senales.map((s) => (
                  <li key={s.texto} className="flex gap-2">
                    <span aria-hidden="true">{s.peso < 0 ? "•" : "✓"}</span>
                    {s.texto}
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="mt-3 text-sm text-text-muted">{a.disposicion.consejo}</p>
            <button
              type="button"
              className="boton boton-borde mt-4"
              onClick={() => setAbrirChequeo((x) => !x)}
              aria-expanded={abrirChequeo}
            >
              {chequeoHoy ? "Cambiar cómo amanecí" : "Registrar cómo amanecí"}
            </button>
            {abrirChequeo ? (
              <div className="mt-5 border-t border-border pt-5">
                <FormularioChequeo
                  inicial={chequeoHoy}
                  soloLectura={estado.modo === "ejemplo"}
                  alGuardar={() => setAbrirChequeo(false)}
                />
              </div>
            ) : null}
          </section>

          <section aria-labelledby="t-semana" className="tarjeta p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="t-semana" className="font-semibold">
                Esta semana{sem ? ` · ${NOMBRE_FASE[sem.fase]}` : ""}
              </h2>
              <p className="cifra text-sm text-text-muted">
                {formatoKm(kmHechos)} de {formatoKm(kmSemana, 0)}
              </p>
            </div>
            {sem ? (
              <p className="mt-1 text-sm text-text-subtle">
                {PARA_QUE_FASE[sem.fase]}
                {sem.descarga ? " Semana de descarga: menos volumen para asimilar." : ""}
              </p>
            ) : null}
            <ol className="mt-4 grid grid-cols-7 gap-1.5">
              {Array.from({ length: 7 }, (_, k) => {
                const dia = sumarDias(lunes, k);
                const s = semana.find((x) => x.fecha === dia);
                const esHoy = dia === hoy;
                const hecha = s?.estado === "hecha" || s?.estado === "parcial";
                return (
                  <li
                    key={dia}
                    className={`flex flex-col items-center gap-1.5 rounded-xl py-2 ${esHoy ? "bg-surface-3 ring-1 ring-volt/50" : "bg-surface-2"}`}
                  >
                    <span className="text-[0.7rem] text-text-subtle">
                      {nombreDia(diaSemana(dia))}
                    </span>
                    <span
                      className={`flex size-7 items-center justify-center rounded-full text-[0.68rem] font-semibold ${hecha ? "text-volt-ink" : "text-text"}`}
                      style={{
                        background: s
                          ? hecha
                            ? COLOR_TIPO[s.tipo]
                            : "transparent"
                          : "transparent",
                        border: s
                          ? `1.5px solid ${COLOR_TIPO[s.tipo]}`
                          : "1.5px dashed var(--border-strong)",
                      }}
                      title={s ? `${NOMBRE_TIPO[s.tipo]} ${formatoKm(s.km)}` : "Descanso"}
                    >
                      {s && s.km ? Math.round(s.km) : ""}
                    </span>
                    <span className="sr-only">
                      {s ? `${NOMBRE_TIPO[s.tipo]}, ${formatoKm(s.km)}, ${s.estado}` : "Descanso"}
                    </span>
                  </li>
                );
              })}
            </ol>
            <Link
              href="/plan"
              className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-volt hover:underline"
            >
              Ver el plan completo
            </Link>
          </section>
        </div>
      </div>

      <section aria-labelledby="t-forma" className="tarjeta p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="t-forma" className="font-semibold">
            Estado físico y fatiga
          </h2>
          {a.razon != null ? (
            <p className="text-sm text-text-muted">
              Fatiga / estado físico:{" "}
              <strong
                className={`cifra ${a.razon > 1.5 ? "text-alerta" : a.razon > 1.3 ? "text-cuidado" : "text-text"}`}
              >
                {formatoNumero(a.razon, 2)}
              </strong>{" "}
              <span className="text-text-subtle">(cómodo: 0,8 a 1,3)</span>
            </p>
          ) : null}
        </div>
        <div className="mt-4">
          {a.carga.some((d) => d.carga > 0) ? (
            <GraficoForma serie={a.carga} />
          ) : (
            <p className="text-sm text-text-muted">
              Cuando sumes actividades (desde Strava o archivos de Garmin) aquí verás cómo sube tu
              estado físico y cuándo se acumula la fatiga.{" "}
              <Link className="font-semibold text-volt hover:underline" href="/conectar">
                Conectar mis datos
              </Link>
            </p>
          )}
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section aria-labelledby="t-ritmos" className="tarjeta p-5 sm:p-6">
          <h2 id="t-ritmos" className="flex items-center gap-2 font-semibold">
            <PersonStanding aria-hidden="true" className="size-4 text-volt" /> Tus ritmos
          </h2>
          <p className="mt-1 text-sm text-text-subtle">
            Calculados con tu forma: VDOT {formatoNumero(a.plan.vdot, 1)}.
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4">
            <Cifra
              etiqueta="Suave"
              valor={`${formatoRitmo(a.plan.ritmos.suave.min, false)}–${formatoRitmo(a.plan.ritmos.suave.max, false)}`}
              nota="Para conversar"
            />
            <Cifra
              etiqueta={obj.distancia === "42k" ? "Maratón" : "Media maratón"}
              valor={formatoRitmo(
                obj.distancia === "42k" ? a.plan.ritmos.maraton : a.plan.ritmos.media,
                false,
              )}
              nota="Ritmo de carrera"
            />
            <Cifra
              etiqueta="Umbral"
              valor={formatoRitmo(a.plan.ritmos.umbral, false)}
              nota="Una hora a tope"
            />
            <Cifra
              etiqueta="Series"
              valor={formatoRitmo(a.plan.ritmos.series, false)}
              nota="Bloques de 3 a 5 min"
            />
          </dl>
        </section>
        <section aria-labelledby="t-zonas" className="tarjeta p-5 sm:p-6">
          <h2 id="t-zonas" className="flex items-center gap-2 font-semibold">
            <HeartPulse aria-hidden="true" className="size-4 text-volt" /> Tus zonas de pulso
          </h2>
          <p className="mt-1 text-sm text-text-subtle">
            Máximo {a.pulso.fcMax} · reposo {a.pulso.fcReposo} ppm
            {a.pulso.estimado.length ? " (algunos estimados, ajústalos en Conectar)" : ""}.
          </p>
          <ul className="mt-4 space-y-2">
            {zonas.map((z) => (
              <li key={z.n} className="flex items-center gap-3 text-sm">
                <span
                  className="cifra flex h-7 w-10 items-center justify-center rounded-md text-xs font-bold text-bg"
                  style={{ background: `var(--z${z.n})` }}
                >
                  Z{z.n}
                </span>
                <span className="cifra w-20 shrink-0 font-medium">
                  {z.desde}–{z.hasta}
                </span>
                <span className="text-text-muted">{z.para}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
