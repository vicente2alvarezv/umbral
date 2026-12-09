import { Check, CircleDashed, Minus, X } from "lucide-react";
import type { EstadoSesion } from "@/lib/entreno/ajustes";
import type { TipoSesion } from "@/lib/entreno/tipos";

export const COLOR_TIPO: Record<TipoSesion, string> = {
  suave: "var(--z2)",
  rectas: "var(--z2)",
  largo: "var(--z2)",
  ritmo: "var(--z3)",
  umbral: "var(--z4)",
  series: "var(--z5)",
  carrera: "var(--volt)",
  descanso: "var(--z1)",
};

export const NOMBRE_TIPO: Record<TipoSesion, string> = {
  suave: "Suave",
  rectas: "Suave + rectas",
  largo: "Fondo",
  ritmo: "Ritmo",
  umbral: "Umbral",
  series: "Series",
  carrera: "Carrera",
  descanso: "Descanso",
};

export function Zona({ n }: { n: number }) {
  return (
    <span
      className="cifra inline-flex h-6 items-center gap-1.5 rounded-full border border-border-strong px-2 text-xs font-semibold"
      title={`Zona de pulso ${n}`}
    >
      <span
        className="size-2 rounded-full"
        style={{ background: `var(--z${n})` }}
        aria-hidden="true"
      />
      Z{n}
    </span>
  );
}

const ESTADOS: Record<EstadoSesion, { txt: string; clase: string; Icono: typeof Check }> = {
  hecha: { txt: "Hecha", clase: "bg-ok-soft text-ok", Icono: Check },
  parcial: { txt: "En parte", clase: "bg-cuidado-soft text-cuidado", Icono: Minus },
  saltada: { txt: "No se hizo", clase: "bg-surface-3 text-text-muted", Icono: X },
  pendiente: { txt: "Por hacer", clase: "bg-surface-2 text-text-subtle", Icono: CircleDashed },
  hoy: { txt: "Hoy", clase: "bg-volt-soft text-volt", Icono: CircleDashed },
  movida: { txt: "Movida", clase: "bg-surface-3 text-text-muted", Icono: Minus },
};

export function Estado({ estado }: { estado: EstadoSesion }) {
  const e = ESTADOS[estado];
  return (
    <span
      className={`inline-flex h-6 items-center gap-1 rounded-full px-2 text-xs font-semibold ${e.clase}`}
    >
      <e.Icono aria-hidden="true" className="size-3.5" strokeWidth={2.5} />
      {e.txt}
    </span>
  );
}

export function Cifra({
  etiqueta,
  valor,
  nota,
  grande = false,
}: {
  etiqueta: string;
  valor: string;
  nota?: string;
  grande?: boolean;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[0.8rem] text-text-muted">{etiqueta}</p>
      <p className={`cifra mt-1 font-semibold tracking-tight ${grande ? "text-3xl" : "text-xl"}`}>
        {valor}
      </p>
      {nota ? <p className="mt-1 text-xs leading-snug text-text-subtle">{nota}</p> : null}
    </div>
  );
}
