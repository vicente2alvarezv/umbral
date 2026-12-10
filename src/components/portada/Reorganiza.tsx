"use client";

import { CircleAlert, Pause, Play } from "lucide-react";
import { useEffect, useMemo, useReducer } from "react";
import { useEnCliente } from "@/lib/cliente";
import { useCuento } from "./cuento";
import { NOMBRE, crearReorganiza, numero, type Cambio, type Ses } from "./casos";

// "Tu semana se reorganiza" (elegida el 2026-12-10): pasa algo, se tacha lo que no fue, aparece
// "Recalculando…" y Umbral revisa los días que vienen uno por uno; abajo, el mes antes y después.

const CAP = 17_000; // duración de cada caso
const T_AVISO = 400; // aparece lo que pasó
const T_TACHA = 1500; // se tacha
const T_CALC = 2600; // empieza a recalcular
const PASO = 420; // cuánto tarda en revisar cada día
const LARGO = 99_999; // con movimiento reducido se salta directo al final
const TOPE_BARRA = 55; // km de una barra llena

const texto = (s: Ses) =>
  s.tipo === "descanso" ? "Descanso" : `${NOMBRE[s.tipo]} ${numero(s.km)} km`;
const suave = (p: number) => {
  const x = Math.max(0, Math.min(1, p));
  return x * x * (3 - 2 * x);
};

type Reloj = {
  cap: number;
  desde: number;
  ahora: number;
  pausa: boolean;
  auto: boolean;
  reducir: boolean;
};
type Accion =
  | { t: "tic"; ahora: number }
  | { t: "ir"; i: number; ahora: number }
  | { t: "alternar"; ahora: number };

function avanzar(s: Reloj, a: Accion): Reloj {
  if (a.t === "ir")
    return {
      ...s,
      cap: a.i,
      auto: false,
      pausa: s.reducir,
      desde: a.ahora - (s.reducir ? LARGO : 0),
      ahora: a.ahora,
    };
  if (a.t === "alternar")
    return s.pausa
      ? {
          ...s,
          pausa: false,
          auto: true,
          desde: a.ahora - Math.min(s.ahora - s.desde, CAP),
          ahora: a.ahora,
        }
      : { ...s, pausa: true, ahora: a.ahora };
  if (s.desde === 0) return { ...s, desde: a.ahora - (s.reducir ? LARGO : 0), ahora: a.ahora };
  if (s.pausa) return s;
  if (s.auto && a.ahora - s.desde > CAP)
    return { ...s, cap: (s.cap + 1) % 3, desde: a.ahora, ahora: a.ahora };
  return { ...s, ahora: a.ahora };
}

export function Reorganiza() {
  const enCliente = useEnCliente();
  if (!enCliente) return <div className="min-h-[1180px]" aria-hidden="true" />;
  return <Agenda />;
}

function Agenda() {
  const c = useCuento();
  const r = useMemo(() => crearReorganiza(c), [c]);
  const [s, enviar] = useReducer(avanzar, null, () => {
    const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;
    return { cap: 0, desde: 0, ahora: 0, pausa: reducir, auto: true, reducir };
  });
  useEffect(() => {
    const tic = () => enviar({ t: "tic", ahora: performance.now() });
    tic();
    const id = setInterval(tic, 100);
    return () => clearInterval(id);
  }, []);

  const caso = r.casos[s.cap]!;
  const e = Math.max(0, s.ahora - s.desde);
  const g0 = caso.golpe[0]!;
  const listo = T_CALC + (7 - g0) * PASO + 250;
  const fin = listo + 1500;
  const calculando = e >= T_CALC && e < listo;
  const pMes = suave((e - listo) / 1200);

  const dias = r.plan.slice(0, 7).map((o, i) => {
    const ca: Cambio | undefined = caso.cambios[i];
    const esX = !!ca && "x" in ca;
    const golpe = caso.golpe.includes(i) && e >= T_TACHA;
    const tRev = T_CALC + (i - g0) * PASO;
    const revisado = i >= g0 && e >= tRev + PASO;
    const descanso = o.tipo === "descanso";
    const revisando = i >= g0 && !esX && !descanso && e >= tRev && !revisado;
    const cambiado = !!ca && !esX && revisado;
    const tachado = golpe && esX;
    const igual = revisado && !ca && !descanso;
    let nota = "";
    let tono = "text-text-muted";
    if (tachado && ca && "x" in ca) {
      nota = `✕ ${ca.x}`;
      tono = "text-alerta";
    } else if (cambiado && ca && !("x" in ca)) nota = ca.por;
    else if (revisando) {
      nota = "Revisando…";
      tono = "text-text";
    } else if (igual) {
      nota = "✓ Sigue igual";
      tono = "text-ok";
    }
    return {
      i,
      etiqueta: r.etiqueta(i),
      antes: texto(o),
      nuevo: cambiado && ca && !("x" in ca) ? texto(ca) : "",
      marcado: tachado || cambiado || (golpe && !esX),
      nota,
      tono,
      descanso,
      hoy: i === caso.hoy,
      pasado: i < g0,
      caja: revisando
        ? "border-text/40 bg-text/[0.07]"
        : cambiado
          ? "border-cuidado/45 bg-cuidado-soft"
          : tachado || golpe
            ? "border-alerta/40 bg-alerta-soft"
            : "border-border bg-transparent",
    };
  });

  const meses = r.semanas.map((n, k) => {
    const a = r.kmDe(caso.cambios, k, false);
    const b = r.kmDe(caso.cambios, k, true);
    const v = a + (b - a) * pMes;
    let tocada = false;
    for (let i = k * 7; i < k * 7 + 7; i++) if (caso.cambios[i]) tocada = true;
    return {
      n,
      a,
      b,
      anchoA: `${(a / TOPE_BARRA) * 100}%`,
      anchoB: `${(v / TOPE_BARRA) * 100}%`,
      txt:
        pMes <= 0
          ? `${numero(a)} km`
          : a === b
            ? `${numero(a)} km · igual`
            : `${numero(a)} → ${numero(Math.round(v * 2) / 2)} km`,
      nota: pMes >= 1 ? (caso.notas[k] ?? "") : "",
      cambia: pMes > 0 && (a !== b || tocada),
    };
  });
  const totA = meses.reduce((t, m) => t + m.a, 0);
  const totB = meses.reduce((t, m) => t + m.b, 0);
  const progreso = s.pausa || !s.auto ? 100 : Math.min(100, (e / CAP) * 100);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 rounded-[28px] border border-border bg-surface p-3.5">
        <div
          className={`flex items-start gap-3 rounded-[18px] border border-alerta/40 bg-alerta-soft px-3.5 py-3 transition-opacity duration-500 motion-reduce:transition-none ${
            e >= T_AVISO ? "opacity-100" : "opacity-0"
          }`}
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-alerta" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-[13px] text-alerta">{caso.cuando}</span>
            <span className="text-[15px] leading-snug">{caso.que}</span>
          </div>
        </div>

        <div className="flex items-baseline justify-between gap-2 px-0.5">
          <span className="text-sm font-semibold">Tu semana · {r.semanas[0]}</span>
          <span
            aria-live="polite"
            className={`text-[13px] font-semibold ${
              e < T_CALC ? "text-alerta" : calculando ? "text-text" : "text-ok"
            }`}
          >
            {e < T_CALC ? "Pasó algo" : calculando ? "Recalculando…" : "Plan nuevo listo"}
          </span>
        </div>

        <ol className="flex flex-col gap-1.5" aria-label="Tu semana, día por día">
          {dias.map((d) => (
            <li
              key={d.i}
              className={`grid grid-cols-[52px_minmax(0,1fr)_auto] items-start gap-2 rounded-xl border px-2.5 transition-colors duration-300 motion-reduce:transition-none ${d.caja} ${
                d.descanso ? "py-1.5" : "min-h-[78px] py-2"
              }`}
            >
              <span className="text-[13px] leading-5 text-text-muted">{d.etiqueta}</span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span
                  className={`leading-5 ${d.descanso ? "text-[13px]" : "text-[15px]"} ${
                    d.marcado
                      ? "text-text-muted line-through decoration-alerta decoration-2"
                      : d.descanso || d.pasado
                        ? "text-text-muted"
                        : "text-text"
                  }`}
                >
                  {d.antes}
                </span>
                {d.nuevo && (
                  <span className="text-[15px] leading-5 font-semibold text-cuidado">
                    {d.nuevo}
                  </span>
                )}
                {d.nota && <span className={`text-xs leading-4 ${d.tono}`}>{d.nota}</span>}
              </span>
              <span className="text-[11px] leading-5 font-bold tracking-[0.05em]">
                {d.hoy ? "HOY" : ""}
              </span>
            </li>
          ))}
        </ol>

        <div className="flex flex-col gap-2 border-t border-border px-0.5 pt-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold">Tu mes</span>
            <span className="cifra text-[13px]">
              {pMes >= 1 ? `${numero(totA)} → ${numero(totB)} km` : `${numero(totA)} km`}
            </span>
          </div>
          <span className="text-xs text-text-muted">
            Punteado: tu plan antes. Lleno: tu plan nuevo.
          </span>
          <ul className="flex flex-col gap-2" aria-label="Kilómetros de cada semana">
            {meses.map((m) => (
              <li key={m.n} className="grid grid-cols-[96px_minmax(0,1fr)] items-start gap-2.5">
                <span className="text-xs leading-4 text-text-muted">{m.n}</span>
                <span className="flex min-w-0 flex-col gap-[3px]">
                  <span aria-hidden="true" className="relative block h-2.5 rounded-full bg-text/5">
                    <span
                      className={`absolute inset-y-0 left-0 rounded-full ${m.cambia ? "bg-cuidado" : "bg-surface-3"}`}
                      style={{ width: m.anchoB }}
                    />
                    <span
                      className="absolute inset-y-0 left-0 rounded-full border border-dashed border-text/50"
                      style={{ width: m.anchoA }}
                    />
                  </span>
                  <span className="cifra text-xs leading-4">{m.txt}</span>
                  <span className="min-h-4 text-xs leading-4 text-cuidado">{m.nota}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div
          className={`flex flex-col gap-1 rounded-[18px] border border-ok/40 bg-ok-soft px-3.5 py-3 transition-opacity duration-500 motion-reduce:transition-none ${
            e >= fin ? "opacity-100" : "opacity-0"
          }`}
        >
          <span className="text-xl font-bold text-ok">{caso.calma}</span>
          <span className="text-sm leading-relaxed">
            {caso.resumen} {caso.meta}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {r.casos.map((x, i) => (
          <button
            key={x.nombre}
            type="button"
            aria-pressed={i === s.cap}
            onClick={() => enviar({ t: "ir", i, ahora: performance.now() })}
            className={`min-h-11 rounded-full border px-3.5 text-sm font-medium transition-colors ${
              i === s.cap
                ? "border-volt bg-volt font-semibold text-volt-ink"
                : "border-border-strong hover:border-volt"
            }`}
          >
            {x.nombre}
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
        Ejemplo: atleta inventado que prepara una maratón. El plan sale del motor de Umbral; los
        cambios de cada caso son un ejemplo.
      </p>
    </div>
  );
}
