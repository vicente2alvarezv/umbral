"use client";

import { CircleAlert, CircleCheck, Info } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useEstado } from "@/lib/almacen";
import {
  GRUPOS,
  perfilAtleta,
  type GrupoDeporte,
  type Hallazgo,
  type PerfilAtleta,
  type SemanaHoras,
} from "@/lib/entreno/atleta";
import { diaMes, fechaCorta, hoyLocal } from "@/lib/entreno/fechas";
import { formatoDuracion, formatoNumero, formatoRitmo } from "@/lib/entreno/formato";
import { ritmosDeVdot } from "@/lib/entreno/vdot";
import { AvisoEjemplo, Cargando } from "./ConDatos";
import { GraficoForma } from "./GraficoForma";
import { Cifra } from "./piezas";

/** Colores por deporte (validados juntos sobre el fondo oscuro; "otros" es el gris neutro). */
export const COLOR_GRUPO: Record<GrupoDeporte, string> = {
  natacion: "var(--z3)",
  carrera: "var(--z2)",
  bici: "var(--z4)",
  otros: "var(--z1)",
};

const ICONO_TONO = {
  bien: { Icono: CircleCheck, clase: "text-ok" },
  ojo: { Icono: CircleAlert, clase: "text-cuidado" },
  info: { Icono: Info, clase: "text-text-muted" },
} as const;

function TarjetaHallazgo({ h }: { h: Hallazgo }) {
  const { Icono, clase } = ICONO_TONO[h.tono];
  return (
    <li className="tarjeta flex gap-3 p-4 sm:p-5">
      <Icono aria-hidden="true" className={`mt-0.5 size-5 shrink-0 ${clase}`} />
      <div className="min-w-0">
        <h3 className="font-semibold">{h.titulo}</h3>
        <p className="mt-1 text-sm leading-relaxed text-text-muted">{h.texto}</p>
      </div>
    </li>
  );
}

function horasCortas(h: number): string {
  return h < 1 ? `${Math.round(h * 60)} min` : `${formatoNumero(h, 1)} h`;
}

/** Horas por semana, apiladas por deporte. Se toca (o se pasa el mouse) para ver el detalle. */
function GraficoSemanas({ semanas }: { semanas: SemanaHoras[] }) {
  const [sel, setSel] = useState<number>(semanas.length - 1);
  const total = (s: SemanaHoras) => GRUPOS.reduce((t, g) => t + s.horas[g.id], 0);
  const max = Math.max(1, ...semanas.map(total));
  const elegida = semanas[sel]!;
  return (
    <div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-muted" aria-hidden="true">
        {GRUPOS.map((g) => (
          <li key={g.id} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: COLOR_GRUPO[g.id] }} />
            {g.nombre}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex h-44 items-end gap-1.5 sm:gap-2" aria-hidden="true">
        {semanas.map((s, i) => {
          const t = total(s);
          return (
            <button
              key={s.lunes}
              type="button"
              tabIndex={-1}
              onClick={() => setSel(i)}
              onMouseEnter={() => setSel(i)}
              className={`flex h-full min-w-0 flex-1 flex-col justify-end rounded-md px-0.5 ${i === sel ? "bg-surface-2" : ""}`}
            >
              <span
                className="flex w-full flex-col-reverse gap-[2px] overflow-hidden rounded-t-[4px]"
                style={{ height: `${(t / max) * 100}%` }}
              >
                {GRUPOS.map((g) =>
                  s.horas[g.id] > 0 ? (
                    <span
                      key={g.id}
                      className="w-full"
                      style={{
                        flexGrow: s.horas[g.id],
                        background: COLOR_GRUPO[g.id],
                        minHeight: 2,
                      }}
                    />
                  ) : null,
                )}
              </span>
            </button>
          );
        })}
      </div>
      <div
        className="mt-1 flex gap-1.5 text-[0.65rem] text-text-subtle sm:gap-2"
        aria-hidden="true"
      >
        {semanas.map((s, i) => (
          <span key={s.lunes} className="min-w-0 flex-1 text-center">
            {i % 3 === 2 || i === semanas.length - 1 ? diaMes(s.lunes) : ""}
          </span>
        ))}
      </div>
      <p className="cifra mt-3 text-sm text-text-muted" aria-live="polite">
        Semana del {fechaCorta(elegida.lunes)}:{" "}
        <span className="font-semibold text-text">{horasCortas(total(elegida))}</span>
        {GRUPOS.filter((g) => elegida.horas[g.id] > 0)
          .map((g) => ` · ${g.nombre} ${horasCortas(elegida.horas[g.id])}`)
          .join("")}
      </p>
      <table className="sr-only">
        <caption>Horas de entrenamiento por semana y deporte</caption>
        <thead>
          <tr>
            <th>Semana</th>
            {GRUPOS.map((g) => (
              <th key={g.id}>{g.nombre}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {semanas.map((s) => (
            <tr key={s.lunes}>
              <td>{fechaCorta(s.lunes)}</td>
              {GRUPOS.map((g) => (
                <td key={g.id}>{horasCortas(s.horas[g.id])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Contenido({ p, nombre }: { p: PerfilAtleta; nombre?: string }) {
  const ritmos = p.vdot ? ritmosDeVdot(p.vdot.valor) : null;
  const frescura = p.hoy ? Math.round(p.hoy.frescura) : null;
  return (
    <div className="space-y-8">
      <header>
        <p className="etiqueta">Mi perfil</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
          {nombre ? `${nombre}, así entrenas` : "Así entrenas"}
        </h1>
        <p className="mt-3 max-w-2xl text-text-muted">
          Análisis de tus {p.nActividades} actividades desde el {fechaCorta(p.desde)}. Se actualiza
          cada vez que traes lo nuevo, y no necesita un plan.
        </p>
      </header>

      <section
        aria-label="Resumen"
        className="tarjeta grid grid-cols-2 gap-5 p-5 sm:grid-cols-4 sm:p-6"
      >
        <Cifra
          etiqueta="Horas por semana"
          valor={horasCortas(p.mes.horas)}
          nota="promedio del último mes"
          grande
        />
        <Cifra
          etiqueta="Sesiones por semana"
          valor={formatoNumero(p.mes.sesiones, 1)}
          nota="promedio del último mes"
          grande
        />
        <Cifra
          etiqueta="Estado físico"
          valor={p.hoy ? formatoNumero(p.hoy.forma) : "—"}
          nota="carga diaria promedio de 6 semanas"
          grande
        />
        <Cifra
          etiqueta="Frescura"
          valor={frescura == null ? "—" : `${frescura > 0 ? "+" : ""}${frescura}`}
          nota={
            frescura == null
              ? "faltan datos"
              : frescura > 5
                ? "con energía: buen momento para algo fuerte"
                : frescura < -20
                  ? "con carga acumulada: toca suave"
                  : "en equilibrio"
          }
          grande
        />
      </section>

      <section aria-labelledby="t-veo">
        <h2 id="t-veo" className="text-xl font-semibold">
          Lo que veo en tus datos
        </h2>
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {p.hallazgos.map((h) => (
            <TarjetaHallazgo key={h.titulo} h={h} />
          ))}
        </ul>
      </section>

      <section aria-labelledby="t-semanas" className="tarjeta p-5 sm:p-6">
        <h2 id="t-semanas" className="font-semibold">
          Horas por semana, por deporte
        </h2>
        <p className="mt-1 text-sm text-text-muted">Últimas 12 semanas. Toca una barra.</p>
        <div className="mt-4">
          <GraficoSemanas semanas={p.semanas} />
        </div>
      </section>

      <section aria-labelledby="t-forma" className="tarjeta p-5 sm:p-6">
        <h2 id="t-forma" className="font-semibold">
          Estado físico y fatiga
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-text-muted">
          Suma trote, bici y natación: el corazón no distingue. La línea azul es lo que vienes
          construyendo (6 semanas); la naranja, lo que cargaste esta semana.
        </p>
        <div className="mt-4">
          <GraficoForma serie={p.serie} />
        </div>
      </section>

      {p.competencias.length ? (
        <section aria-labelledby="t-comp" className="tarjeta p-5 sm:p-6">
          <h2 id="t-comp" className="font-semibold">
            Competencias que encontré
          </h2>
          <ul className="mt-3 divide-y divide-border">
            {p.competencias.map((c) => (
              <li key={c.dia} className="cifra flex flex-wrap justify-between gap-2 py-3 text-sm">
                <span>
                  <span className="font-semibold">{c.nombre}</span>{" "}
                  <span className="text-text-muted">· {fechaCorta(c.dia)}</span>
                </span>
                <span className="text-text-muted">
                  Nado {formatoDuracion(c.nado.duracionS)} · Bici{" "}
                  {formatoDuracion(c.bici.duracionS)} · Trote {formatoDuracion(c.trote.duracionS)} ·
                  Total ≈{" "}
                  <span className="font-semibold text-text">{formatoDuracion(c.totalS)}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {p.vdot && ritmos ? (
          <section aria-labelledby="t-correr" className="tarjeta p-5 sm:p-6">
            <h2 id="t-correr" className="font-semibold">
              Corriendo, hoy podrías hacer
            </h2>
            <p className="mt-1 text-sm text-text-muted">Calculado con {p.vdot.fuente}.</p>
            <dl className="cifra mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              {p.predicciones.map((x) => (
                <div key={x.nombre}>
                  <dt className="text-text-muted">{x.nombre}</dt>
                  <dd className="text-lg font-semibold">{formatoDuracion(x.tiempoS)}</dd>
                </div>
              ))}
            </dl>
            <p className="cifra mt-4 text-sm text-text-muted">
              Tus ritmos: suave {formatoRitmo(ritmos.suave.max, false)}–
              {formatoRitmo(ritmos.suave.min)} · umbral {formatoRitmo(ritmos.umbral)} · series{" "}
              {formatoRitmo(ritmos.series)}
            </p>
          </section>
        ) : null}
        <section aria-labelledby="t-zonas" className="tarjeta p-5 sm:p-6">
          <h2 id="t-zonas" className="font-semibold">
            Tus zonas de pulso
          </h2>
          <p className="mt-1 text-sm text-text-muted">
            Máximo {p.pulso.fcMax} · reposo {p.pulso.fcReposo}.{" "}
            <Link
              href="/conectar#t-perfil"
              className="text-volt underline-offset-4 hover:underline"
            >
              Ajustar
            </Link>
          </p>
          <ul className="cifra mt-3 space-y-1.5 text-sm">
            {p.zonas.map((z) => (
              <li key={z.n} className="flex items-center gap-3">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ background: `var(--z${z.n})` }}
                  aria-hidden="true"
                />
                <span className="w-24 shrink-0 font-semibold">
                  Z{z.n} {z.nombre}
                </span>
                <span className="text-text-muted">
                  {z.desde}–{z.hasta} ppm
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="tarjeta flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h2 className="font-semibold">¿Tienes una carrera en mente?</h2>
          <p className="mt-1 text-sm text-text-muted">
            Con un objetivo, Umbral arma tu plan y lo ajusta con cada actividad.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/actividades" className="boton boton-borde">
            Ver cada actividad
          </Link>
          <Link href="/empezar" className="boton boton-volt">
            Crear mi plan
          </Link>
        </div>
      </section>
    </div>
  );
}

export function VistaPerfil() {
  const estado = useEstado();
  const p = useMemo(
    () =>
      estado ? perfilAtleta(estado.actividades, estado.perfil, estado.chequeos, hoyLocal()) : null,
    [estado],
  );
  if (!estado) return <Cargando />;
  if (!p)
    return (
      <div className="tarjeta mx-auto max-w-xl p-6 text-center sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight">Conecta tus datos y te analizo</h1>
        <p className="mt-3 text-text-muted">
          Apenas traes tus entrenamientos de Strava o de tu reloj, aquí ves cómo entrenas: horas por
          deporte, carga, intensidad, competencias y tu nivel corriendo.
        </p>
        <Link href="/conectar" className="boton boton-volt mt-6">
          Conectar mis datos
        </Link>
      </div>
    );
  return (
    <>
      {estado.modo === "ejemplo" ? <AvisoEjemplo /> : null}
      <Contenido p={p} nombre={estado.modo === "ejemplo" ? undefined : estado.perfil.nombre} />
    </>
  );
}
