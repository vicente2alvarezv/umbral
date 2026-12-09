"use client";

import { FileText } from "lucide-react";
import { useEffect, useRef } from "react";
import { nombreDia } from "@/lib/entreno/fechas";
import { formatoDuracion, formatoKm, formatoNumero, formatoRitmo } from "@/lib/entreno/formato";
import { NOMBRE_CORTO, type Cuento } from "./cuento";
import { COLORES, Escena, rgba, useCapitulos } from "./escena";

// C · Papel contra Umbral: el mismo día del mismo atleta, lado a lado. A la izquierda un plan
// bajado de internet, que no cambia; a la derecha Umbral, que cambia y dice por qué.

const rango = (r?: { min: number; max: number }) =>
  !r
    ? ""
    : r.max - r.min < 3
      ? formatoRitmo(r.min)
      : `${formatoRitmo(r.min, false)}–${formatoRitmo(r.max)}`;

type Lado = { titulo: string; cifra: string; detalle: string; nota: string };
type Situacion = { evento: string; papel: Lado; umbral: Lado & { antes?: string } };

function Semanita({ c, ajustada }: { c: Cuento; ajustada: boolean }) {
  const max = Math.max(...c.semana.map((d) => d.km));
  return (
    <div className="mt-3 flex h-12 items-end gap-1" aria-hidden="true">
      {c.semana.map((d) => {
        const km = ajustada ? d.kmAhora : d.km;
        const tipo = ajustada ? d.tipoAhora : d.tipo;
        return (
          <div key={d.dia} className="flex flex-1 flex-col items-center gap-0.5">
            <div
              className="w-full rounded-[3px]"
              style={{
                height: `${Math.max(2, (km / max) * 34)}px`,
                background: ajustada ? rgba(COLORES[tipo], 0.9) : "rgba(40,38,32,0.35)",
                transition: "height 600ms ease, background 600ms ease",
              }}
            />
            <span className={`text-[9px] ${ajustada ? "text-text-subtle" : "text-[#5c584e]"}`}>
              {nombreDia(d.i).slice(0, 1)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function ConceptoPapel({ c }: { c: Cuento }) {
  const estado = useCapitulos(4, 7500);
  const hoy = c.hoyDia;
  const m = c.mananas;
  const sp = c.semanaPasada;
  const umbralAntes = formatoRitmo(c.ritmosAntes.umbral);
  const umbralAhora = formatoRitmo(c.ritmosAhora.umbral);

  const situaciones: Situacion[] = [
    {
      evento: `${nombreDia(hoy.i, true).replace(/^./, (x) => x.toUpperCase())}. Dormiste ${formatoNumero(m.hoy.sueno ?? 0, 1)} horas y tu pulso al despertar subió a ${m.hoy.fcReposo}.`,
      papel: {
        titulo: NOMBRE_CORTO[hoy.tipo],
        cifra: formatoKm(hoy.km),
        detalle: `a ${rango(hoy.ritmo)}`,
        nota: "No sabe cómo amaneciste.",
      },
      umbral: {
        titulo: "Trote suave",
        cifra: formatoKm(hoy.kmAhora),
        antes: formatoKm(hoy.km),
        detalle: `a ${rango(hoy.ritmoAhora)}`,
        nota: `Pulso ${m.hoy.fcReposo} (tu normal ${m.pulsoNormal}), variabilidad baja y poco sueño.`,
      },
    },
    {
      evento: sp
        ? `La semana pasada corriste ${formatoKm(sp.hecho)} de ${formatoKm(sp.planificado)} y no hiciste las series.`
        : "La semana pasada no hiciste las series.",
      papel: {
        titulo: "Esta semana",
        cifra: "Igual",
        detalle: "como si todo se hubiera hecho",
        nota: "No sabe qué corriste.",
      },
      umbral: {
        titulo: "Las series",
        cifra: "No se recuperan",
        detalle: "seguimos con lo que viene",
        nota: "Dos días fuertes seguidos cansan más de lo que aportan.",
      },
    },
    {
      evento: "En tus últimos rodajes fuiste más rápido con el mismo pulso.",
      papel: {
        titulo: "Ritmo de umbral",
        cifra: umbralAntes,
        detalle: "las 24 semanas",
        nota: "Queda como el día que lo bajaste.",
      },
      umbral: {
        titulo: "Ritmo de umbral",
        cifra: umbralAhora,
        antes: umbralAntes,
        detalle: "desde esta semana",
        nota: "Estás más en forma que cuando armaste el plan.",
      },
    },
    {
      evento: `El día de la carrera: ${c.objetivo.nombreCarrera?.replace(" (ejemplo)", "").toLowerCase() ?? "maratón"} en ${c.semanas.length - c.iSemanaHoy} semanas.`,
      papel: {
        titulo: "Tu tiempo meta",
        cifra: formatoDuracion(c.carreraAntes).replace(/:\d\d$/, ""),
        detalle: "horas, con tu 10K de hace 9 semanas",
        nota: "Nunca se actualiza.",
      },
      umbral: {
        titulo: "Tu forma de hoy da",
        cifra: formatoDuracion(c.carreraAhora).replace(/:\d\d$/, ""),
        antes: formatoDuracion(c.carreraAntes).replace(/:\d\d$/, ""),
        detalle: "horas, con tus rodajes recientes",
        nota: "Se recalcula con cada carrera. Si entrenas menos, también baja.",
      },
    },
  ];

  const s = situaciones[estado.cap]!;
  const umbralRef = useRef<HTMLDivElement>(null);
  const eventoRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    eventoRef.current?.animate(
      [
        { opacity: 0, transform: "translateY(-6px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 450, easing: "ease-out" },
    );
    umbralRef.current?.animate(
      [
        { opacity: 0, transform: "translateY(10px)" },
        { opacity: 0, transform: "translateY(10px)", offset: 0.4 },
        { opacity: 1, transform: "none" },
      ],
      { duration: 1100, easing: "ease-out" },
    );
  }, [estado.cap]);

  return (
    <Escena
      titular="Un plan de papel no sabe cómo amaneciste"
      bajada="El mismo día del mismo atleta: lo que dice un plan bajado de internet y lo que dice Umbral."
      estado={estado}
      capitulos={[
        { nombre: "Mal día", titulo: "Un mal día", texto: situaciones[0]!.umbral.nota },
        {
          nombre: "Saltada",
          titulo: "Una sesión que no hiciste",
          texto:
            "El papel sigue como si nada. Umbral lo ve en Strava o en tu reloj y no te carga la sesión perdida a otro día.",
        },
        {
          nombre: "Más forma",
          titulo: `${umbralAntes} → ${umbralAhora}`,
          texto: `Comparando ritmo y pulso de tus rodajes, Umbral nota que estás más en forma: tus ritmos se aceleran ${Math.round(c.ritmosAntes.umbral - c.ritmosAhora.umbral)} segundos por km.`,
        },
        {
          nombre: "Carrera",
          titulo: "Tu meta, al día",
          texto:
            "Con tus datos de hoy, no con los del día que empezaste. Así sabes a qué ritmo salir el día de la carrera.",
        },
      ]}
      visual={
        <div
          className="rounded-3xl border border-border bg-surface/60 p-3 sm:p-5"
          role="img"
          aria-label={`Comparación: ${s.evento} Un plan de papel dice ${s.papel.titulo} ${s.papel.cifra}. Umbral dice ${s.umbral.titulo} ${s.umbral.cifra}, porque ${s.umbral.nota}`}
        >
          <p
            ref={eventoRef}
            className="flex min-h-[3.2em] items-center justify-center rounded-2xl bg-surface-3 px-3 py-2 text-center text-sm font-medium sm:text-base"
          >
            {s.evento}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:gap-4">
            <div className="flex -rotate-1 flex-col rounded-2xl bg-[#ebe7dc] p-3 text-[#26241f] shadow-[0_10px_30px_-12px_rgba(0,0,0,0.7)] sm:p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.08em] text-[#5c584e] uppercase">
                <FileText aria-hidden="true" className="size-3.5" />
                Plan en PDF
              </p>
              <p className="mt-3 text-sm text-[#4a463d]">{s.papel.titulo}</p>
              <p className="cifra text-[1.55rem] leading-tight font-semibold tracking-[-0.03em] sm:text-3xl">
                {s.papel.cifra}
              </p>
              <p className="text-sm text-[#4a463d]">{s.papel.detalle}</p>
              <p className="mt-3 flex-1 text-[13px] text-[#6b665a] italic">{s.papel.nota}</p>
              <Semanita c={c} ajustada={false} />
            </div>
            <div className="flex flex-col rounded-2xl border border-border-strong bg-surface-2 p-3 sm:p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.08em] text-text-subtle uppercase">
                <span className="size-2 rounded-full bg-ok" aria-hidden="true" />
                Umbral
              </p>
              <div ref={umbralRef}>
                <p className="mt-3 text-sm text-text-muted">{s.umbral.titulo}</p>
                <p className="cifra text-[1.55rem] leading-tight font-semibold tracking-[-0.03em] sm:text-3xl">
                  {s.umbral.cifra}
                </p>
                <p className="text-sm text-text-muted">
                  {s.umbral.antes ? (
                    <span className="mr-1 text-text-subtle line-through">{s.umbral.antes}</span>
                  ) : null}
                  {s.umbral.detalle}
                </p>
                <p className="mt-3 text-[13px] leading-snug text-text">
                  <span className="font-semibold text-ok">Por qué: </span>
                  {s.umbral.nota}
                </p>
              </div>
              <div className="flex-1" />
              <Semanita c={c} ajustada />
            </div>
          </div>
        </div>
      }
    />
  );
}
