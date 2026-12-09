import { Sparkles } from "lucide-react";
import type { SesionViva } from "@/lib/entreno/ajustes";
import { fechaCorta } from "@/lib/entreno/fechas";
import { formatoKm, formatoMinutos, formatoRitmo } from "@/lib/entreno/formato";
import { COLOR_TIPO, Estado, NOMBRE_TIPO, Zona } from "./piezas";

export function TarjetaSesion({ s, destacada = false }: { s: SesionViva; destacada?: boolean }) {
  const cambiada = s.tipoOriginal != null || s.kmOriginal != null;
  const minutos = s.ritmo && s.km ? (s.km * (s.ritmo.min + s.ritmo.max)) / 2 : null;
  return (
    <article
      className={`tarjeta relative overflow-hidden ${destacada ? "p-5 sm:p-6" : "p-4"}`}
      style={{ borderColor: destacada ? "var(--border-strong)" : undefined }}
    >
      <span
        className="absolute inset-y-0 left-0 w-1"
        style={{ background: COLOR_TIPO[s.tipo] }}
        aria-hidden="true"
      />
      <div className="flex flex-wrap items-center gap-2">
        <span className="etiqueta">{NOMBRE_TIPO[s.tipo]}</span>
        <span className="text-xs text-text-subtle">· {fechaCorta(s.fecha)}</span>
        <span className="ml-auto">
          <Estado estado={s.estado} />
        </span>
      </div>
      <h3 className={`mt-2 font-semibold tracking-tight ${destacada ? "text-2xl" : "text-lg"}`}>
        {s.titulo}
      </h3>
      {s.tipo !== "descanso" ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          <p className="cifra text-2xl font-semibold tracking-tight">
            {formatoKm(s.km)}
            {s.kmOriginal != null && s.kmOriginal !== s.km ? (
              <span className="ml-2 text-base font-normal text-text-subtle line-through">
                {formatoKm(s.kmOriginal)}
              </span>
            ) : null}
          </p>
          {s.ritmo ? (
            <p className="cifra text-text-muted">
              {formatoRitmo(s.ritmo.min, false)}–{formatoRitmo(s.ritmo.max)}
            </p>
          ) : null}
          {minutos ? <p className="text-text-muted">~{formatoMinutos(minutos)}</p> : null}
          {s.zona ? <Zona n={s.zona} /> : null}
        </div>
      ) : null}
      <p className={`mt-3 leading-relaxed text-text-muted ${destacada ? "" : "text-sm"}`}>
        {s.detalle}
      </p>
      {cambiada ? (
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-volt-soft px-3 py-2 text-sm text-text">
          <Sparkles aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-volt" />
          Umbral ajustó esta sesión con tus datos. Abajo te explica por qué.
        </p>
      ) : null}
      {s.actividad ? (
        <p className="cifra mt-3 text-sm text-text-muted">
          Hiciste {formatoKm(s.actividad.distanciaM / 1000)} a{" "}
          {formatoRitmo(s.actividad.duracionS / (s.actividad.distanciaM / 1000 || 1))}
          {s.actividad.fcMedia ? ` · ${s.actividad.fcMedia} ppm` : ""}
        </p>
      ) : null}
    </article>
  );
}
