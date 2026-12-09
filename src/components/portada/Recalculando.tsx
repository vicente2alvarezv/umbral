"use client";

import { CircleAlert, CircleCheck, Flag, LoaderCircle, Pause, Play } from "lucide-react";
import { useEffect, useMemo, useReducer } from "react";
import { useEnCliente } from "@/lib/cliente";
import { fechaLarga, nombreDia } from "@/lib/entreno/fechas";
import { formatoKm, formatoMinutos, formatoRitmo } from "@/lib/entreno/formato";
import { DISTANCIAS } from "@/lib/entreno/tipos";
import { useCuento } from "./cuento";

// "Recalculando" (elegida el 2026-12-09): como el GPS del auto. Pasa algo (amaneciste cansado,
// quedó una sesión sin hacer, estás más rápido) y Umbral rehace el camino a la carrera.
// Cada cifra sale del motor real sobre el atleta de ejemplo.

const CAP = 7500; // duración de cada capítulo
const AVISO = 1900; // hasta aquí se muestra lo que pasó
const CALCULA = 3400; // hasta aquí, "Recalculando…"
const LARGO = 99_999; // con movimiento reducido se salta directo al final
const CLAVES = new Set(["series", "umbral", "ritmo", "largo"]);

type Rango = { min: number; max: number };
const rango = (r?: Rango) =>
  r ? `${formatoRitmo(r.min, false)}–${formatoRitmo(r.max, false)}` : "";
const horas = (h: number) => formatoMinutos(h * 3600).replace(/ /g, " ");
const conMayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const diaDe = (dia: string, i: number) => `${nombreDia(i, true)} ${Number(dia.slice(8))}`;

function useRuta() {
  const c = useCuento();
  return useMemo(() => {
    const hoy = c.hoyDia;
    const m = c.mananas;
    const sueno = m.hoy.sueno ?? m.suenoNormal;
    const difPulso = (m.hoy.fcReposo ?? m.pulsoNormal) - m.pulsoNormal;
    const diferencias = c.rodajes.map((r) => r.esperado - r.ritmo);
    const masRapido = Math.round(
      diferencias.reduce((s, x) => s + x, 0) / Math.max(1, diferencias.length),
    );
    const saltada = c.saltada?.titulo.match(/"(.+)"/)?.[1];
    const antes = formatoMinutos(c.carreraAntes);
    const ahora = formatoMinutos(c.carreraAhora);
    const pasada = c.semanaPasada;
    return {
      hoy: {
        dia: `Hoy · ${diaDe(hoy.dia, hoy.i)}`,
        antes: `${hoy.titulo} · ${formatoKm(hoy.km)}`,
        antesRitmo: rango(hoy.ritmo),
        ahora: `Trote suave · ${formatoKm(hoy.kmAhora)}`,
      },
      proximas: c.semana
        .filter((d) => d.i > hoy.i && CLAVES.has(d.tipo))
        .slice(0, 2)
        .map((d) => ({
          dia: conMayuscula(diaDe(d.dia, d.i)),
          titulo: `${d.titulo} · ${formatoKm(d.km)}`,
          antes: rango(d.ritmo),
          ahora: rango(d.ritmoAhora),
        })),
      suaveAntes: rango(c.ritmosAntes.suave),
      suaveAhora: rango(c.ritmosAhora.suave),
      pasada: pasada
        ? `${formatoKm(pasada.hecho).replace(" km", "")} de ${formatoKm(pasada.planificado)}`
        : null,
      semanasMas: c.semanas.length - c.iSemanaHoy - 1,
      faltan: c.semanas.length - c.iSemanaHoy,
      meta: `${DISTANCIAS[c.objetivo.distancia].nombre} · ${fechaLarga(c.objetivo.fecha)}`,
      antes,
      ahora,
      capitulos: [
        {
          nombre: "Amaneciste cansado",
          aviso: [
            "Amaneciste cansado",
            `Dormiste ${horas(sueno)} y tu pulso está ${difPulso} más alto que lo normal.`,
          ],
          listo: [
            `Nueva ruta: hoy, trote suave de ${formatoKm(hoy.kmAhora)}`,
            "Tu tiempo estimado no cambia por un día suave.",
          ],
        },
        {
          nombre: "Te saltaste algo",
          aviso: [
            saltada
              ? `La semana pasada no hiciste: ${saltada.toLowerCase()}`
              : "La semana pasada quedó algo sin hacer",
            pasada
              ? `Corriste ${formatoKm(pasada.hecho)} de los ${formatoKm(pasada.planificado)} planeados.`
              : "",
          ],
          listo: [
            "No la sumamos a otro día",
            "Dos días fuertes seguidos cansan más de lo que sirven. Seguimos con lo que viene.",
          ],
        },
        {
          nombre: "Estás más rápido",
          aviso: [
            "Estás corriendo más rápido",
            `Con el mismo pulso, vas ${masRapido} s por km más rápido de lo que el plan esperaba.`,
          ],
          listo: [
            `Tiempo estimado: ${ahora}`,
            `Antes era ${antes}. Tus ritmos se ajustaron solos.`,
          ],
        },
      ],
    };
  }, [c]);
}

type Reloj = { cap: number; desde: number; ahora: number; pausa: boolean; reducir: boolean };
type Accion =
  | { t: "tic"; ahora: number }
  | { t: "ir"; i: number; ahora: number }
  | { t: "alternar"; ahora: number };

function avanzar(s: Reloj, a: Accion): Reloj {
  if (a.t === "ir")
    return {
      ...s,
      cap: a.i,
      pausa: true,
      desde: a.ahora - (s.reducir ? LARGO : 0),
      ahora: a.ahora,
    };
  if (a.t === "alternar")
    return s.pausa
      ? {
          ...s,
          pausa: false,
          desde: a.ahora - Math.min(s.ahora - s.desde, CALCULA + 300),
          ahora: a.ahora,
        }
      : { ...s, pausa: true };
  if (s.desde === 0) return { ...s, desde: a.ahora - (s.reducir ? LARGO : 0), ahora: a.ahora };
  if (!s.pausa && a.ahora - s.desde > CAP)
    return { ...s, cap: (s.cap + 1) % 3, desde: a.ahora, ahora: a.ahora };
  return { ...s, ahora: a.ahora };
}

export function Recalculando() {
  const enCliente = useEnCliente();
  if (!enCliente) return <div className="min-h-[640px]" aria-hidden="true" />;
  return <Ruta />;
}

function Ruta() {
  const r = useRuta();
  const [s, enviar] = useReducer(avanzar, null, () => {
    const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;
    return { cap: 0, desde: 0, ahora: 0, pausa: reducir, reducir };
  });
  useEffect(() => {
    const tic = () => enviar({ t: "tic", ahora: performance.now() });
    tic();
    const id = setInterval(tic, 100);
    return () => clearInterval(id);
  }, []);

  const e = Math.max(0, s.ahora - s.desde);
  const fase = e < AVISO ? "aviso" : e < CALCULA ? "calcula" : "listo";
  const listo = fase === "listo";
  const hoyCambio = s.cap > 0 || listo;
  const saltada = s.cap > 1 || (s.cap === 1 && listo);
  const rapido = s.cap === 2 && listo;
  const cap = r.capitulos[s.cap]!;
  const [titulo, texto] =
    fase === "aviso"
      ? cap.aviso
      : fase === "calcula"
        ? ["Recalculando…", "Ajustando tu plan con lo que pasó."]
        : cap.listo;
  const progreso = s.pausa ? 100 : Math.min(100, (e / CAP) * 100);
  const suave = rapido ? r.suaveAhora : r.suaveAntes;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3.5 rounded-[28px] border border-border bg-surface p-3.5">
        <div
          aria-live="polite"
          className={`flex min-h-[92px] items-center gap-3.5 rounded-[18px] border-[1.5px] px-4 py-3.5 transition-colors duration-500 motion-reduce:transition-none ${
            fase === "aviso"
              ? "border-cuidado/60 bg-cuidado-soft"
              : fase === "calcula"
                ? "border-forma/50 bg-surface-2"
                : "border-ok/60 bg-ok-soft"
          }`}
        >
          {fase === "aviso" ? (
            <CircleAlert aria-hidden="true" className="size-8 shrink-0 text-cuidado" />
          ) : fase === "calcula" ? (
            <LoaderCircle
              aria-hidden="true"
              className="size-8 shrink-0 animate-spin text-forma motion-reduce:animate-none"
            />
          ) : (
            <CircleCheck aria-hidden="true" className="size-8 shrink-0 text-ok" />
          )}
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-lg leading-tight font-semibold">{titulo}</span>
            <span className="text-sm leading-snug text-text-muted">{texto}</span>
          </div>
        </div>

        <ol
          className="relative flex flex-col gap-3.5 px-1 pt-1"
          aria-label="Tu camino a la carrera"
        >
          <span
            aria-hidden="true"
            className="absolute top-[18px] bottom-[20px] left-[17px] w-1 rounded-full bg-forma/45"
          />
          {r.pasada && (
            <li className="relative flex items-start gap-3.5">
              <span className="mt-[3px] ml-1.5 size-3.5 shrink-0 rounded-full border-[3px] border-surface bg-surface-3" />
              <div className="flex flex-col gap-1">
                <span className="text-[13px] text-text-subtle">Semana pasada</span>
                <span className="cifra text-[15px] text-text-muted">{r.pasada}</span>
                {saltada && (
                  <span className="self-start rounded-full bg-cuidado-soft px-2.5 py-1 text-[13px] text-cuidado">
                    Sesión no hecha: no se suma a otro día
                  </span>
                )}
              </div>
            </li>
          )}
          <li className="relative flex items-start gap-3.5">
            <span
              className={`mt-px ml-[3px] size-5 shrink-0 rounded-full border-[3px] border-surface shadow-[0_0_0_3px_rgb(61_143_230/0.35)] transition-colors duration-500 ${
                hoyCambio ? "bg-cuidado" : "bg-forma"
              }`}
            />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[13px] text-text-subtle">{r.hoy.dia} · estás aquí</span>
              {hoyCambio ? (
                <>
                  <span className="text-sm text-text-subtle line-through">{r.hoy.antes}</span>
                  <span className="text-[17px] font-semibold text-cuidado">{r.hoy.ahora}</span>
                  <span className="cifra text-sm text-text-muted">{suave} por km</span>
                </>
              ) : (
                <>
                  <span className="text-[17px] font-semibold">{r.hoy.antes}</span>
                  <span className="cifra text-sm text-text-muted">{r.hoy.antesRitmo} por km</span>
                </>
              )}
            </div>
          </li>
          {r.proximas.map((p) => (
            <li key={p.dia} className="relative flex items-start gap-3.5">
              <span className="mt-[3px] ml-1.5 size-3.5 shrink-0 rounded-full border-[3px] border-surface bg-forma" />
              <div className="flex flex-col gap-0.5">
                <span className="text-[13px] text-text-subtle">{p.dia}</span>
                <span className="text-[17px] font-semibold">{p.titulo}</span>
                <span
                  className={`cifra text-sm transition-colors duration-500 ${rapido ? "text-ok" : "text-text-muted"}`}
                >
                  {rapido ? p.ahora : p.antes} por km
                </span>
              </div>
            </li>
          ))}
          <li className="relative flex items-center gap-3.5">
            <span className="ml-1.5 size-3.5 shrink-0" aria-hidden="true" />
            <span className="text-sm text-text-subtle">y {r.semanasMas} semanas más</span>
          </li>
          <li className="relative flex items-center gap-3">
            <Flag aria-hidden="true" className="ml-0.5 size-6 shrink-0 fill-text text-text" />
            <span className="font-semibold">{r.meta}</span>
          </li>
        </ol>

        <div className="flex items-end justify-between gap-3 rounded-[18px] bg-surface-2 px-4 py-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-[13px] text-text-muted">Tiempo estimado para la carrera</span>
            <span
              className={`cifra text-3xl font-bold tracking-[-0.02em] transition-colors duration-500 ${rapido ? "text-ok" : "text-text"}`}
            >
              {rapido ? r.ahora : r.antes}
            </span>
          </div>
          <span className="text-right text-sm text-text-muted">
            Faltan
            <br />
            {r.faltan} semanas
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {r.capitulos.map((c, i) => (
          <button
            key={c.nombre}
            type="button"
            aria-pressed={i === s.cap}
            onClick={() => enviar({ t: "ir", i, ahora: performance.now() })}
            className={`min-h-11 rounded-full border px-3.5 text-sm font-medium transition-colors ${
              i === s.cap
                ? "border-volt bg-volt font-semibold text-volt-ink"
                : "border-border-strong hover:border-volt"
            }`}
          >
            {c.nombre}
          </button>
        ))}
        <button
          type="button"
          onClick={() => enviar({ t: "alternar", ahora: performance.now() })}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border-strong px-3.5 text-sm font-medium hover:border-volt"
        >
          {s.pausa ? (
            <Play aria-hidden="true" className="size-4" />
          ) : (
            <Pause aria-hidden="true" className="size-4" />
          )}
          {s.pausa ? "Seguir" : "Pausa"}
        </button>
      </div>
      <div aria-hidden="true" className="h-[3px] overflow-hidden rounded-full bg-border">
        <div className="h-full bg-volt" style={{ width: `${progreso}%` }} />
      </div>
      <p className="px-1 text-[13px] text-text-subtle">
        Atleta de ejemplo con datos inventados. Cifras calculadas con el motor de Umbral.
      </p>
    </div>
  );
}
