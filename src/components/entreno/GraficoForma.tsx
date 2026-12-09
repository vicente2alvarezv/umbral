"use client";

import { useState } from "react";
import type { DiaCarga } from "@/lib/entreno/carga";
import { fechaCorta } from "@/lib/entreno/fechas";
import { formatoNumero } from "@/lib/entreno/formato";

// Estado físico (42 días) y fatiga (7 días) en una sola escala: los dos se miden en puntos de
// carga por día. Pasar el dedo o el mouse muestra el valor de cada día.

const AN = 640;
const AL = 200;
const M = { arriba: 12, abajo: 22, izq: 8, der: 8 };

export function GraficoForma({ serie }: { serie: DiaCarga[] }) {
  const datos = serie.slice(-84);
  const [i, setI] = useState<number | null>(null);
  if (datos.length < 2) return null;
  const max = Math.max(10, ...datos.map((d) => Math.max(d.forma, d.fatiga))) * 1.12;
  const x = (k: number) => M.izq + (k / (datos.length - 1)) * (AN - M.izq - M.der);
  const y = (v: number) => M.arriba + (1 - v / max) * (AL - M.arriba - M.abajo);
  const linea = (clave: "forma" | "fatiga") =>
    datos.map((d, k) => `${k ? "L" : "M"}${x(k).toFixed(1)},${y(d[clave]).toFixed(1)}`).join("");
  const sel = i != null ? datos[i] : datos[datos.length - 1];
  const marcas = [0.25, 0.5, 0.75].map((f) => Math.round(max * f));

  const mover = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * AN;
    const k = Math.round(((px - M.izq) / (AN - M.izq - M.der)) * (datos.length - 1));
    setI(Math.max(0, Math.min(datos.length - 1, k)));
  };

  return (
    <figure className="space-y-3">
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm" aria-live="polite">
        <span className="text-text-muted">{sel ? fechaCorta(sel.dia) : ""}</span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-forma" aria-hidden="true" />
          Estado físico{" "}
          <strong className="cifra font-semibold">{formatoNumero(sel?.forma ?? 0)}</strong>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-fatiga" aria-hidden="true" />
          Fatiga <strong className="cifra font-semibold">{formatoNumero(sel?.fatiga ?? 0)}</strong>
        </span>
        <span className="text-text-muted">
          Frescura{" "}
          <strong className="cifra font-semibold text-text">
            {(sel?.frescura ?? 0) > 0 ? "+" : ""}
            {formatoNumero(sel?.frescura ?? 0)}
          </strong>
        </span>
      </div>
      <svg
        viewBox={`0 0 ${AN} ${AL}`}
        className="h-48 w-full touch-pan-y select-none sm:h-56"
        preserveAspectRatio="none"
        role="img"
        aria-label={`Estado físico ${formatoNumero(datos.at(-1)!.forma)} y fatiga ${formatoNumero(datos.at(-1)!.fatiga)} hoy, en las últimas 12 semanas`}
        onPointerMove={mover}
        onPointerDown={mover}
        onPointerLeave={() => setI(null)}
      >
        {marcas.map((v) => (
          <g key={v}>
            <line
              x1={M.izq}
              x2={AN - M.der}
              y1={y(v)}
              y2={y(v)}
              stroke="var(--border)"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        ))}
        <line
          x1={M.izq}
          x2={AN - M.der}
          y1={y(0)}
          y2={y(0)}
          stroke="var(--border-strong)"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={linea("fatiga")}
          fill="none"
          stroke="var(--serie-fatiga)"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
        />
        <path
          d={linea("forma")}
          fill="none"
          stroke="var(--serie-forma)"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
        />
        {i != null ? (
          <line
            x1={x(i)}
            x2={x(i)}
            y1={M.arriba}
            y2={y(0)}
            stroke="var(--text-muted)"
            strokeDasharray="3 3"
            vectorEffect="non-scaling-stroke"
          />
        ) : null}
      </svg>
      <div className="flex justify-between text-xs text-text-subtle">
        <span>{fechaCorta(datos[0]!.dia)}</span>
        <span>hoy</span>
      </div>
      <figcaption className="text-xs leading-relaxed text-text-subtle">
        Puntos de carga por día (100 = una hora a ritmo de umbral). El estado físico es el promedio
        de 6 semanas; la fatiga, el de 1 semana. Frescura = estado físico − fatiga.
      </figcaption>
    </figure>
  );
}
