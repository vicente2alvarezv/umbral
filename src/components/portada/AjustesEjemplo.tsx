"use client";

import { useMemo } from "react";
import { useEnCliente } from "@/lib/cliente";
import { analizar } from "@/lib/entreno/ajustes";
import { atletaDeEjemplo } from "@/lib/entreno/demo";
import { hoyLocal, lunesDe, sumarDias } from "@/lib/entreno/fechas";

/** Los ajustes reales que el motor hace hoy sobre el atleta de ejemplo. */
export function AjustesEjemplo() {
  const enCliente = useEnCliente();
  return enCliente ? <Lista /> : <div className="min-h-80" aria-hidden="true" />;
}

function Lista() {
  const ajustes = useMemo(() => {
    const hoy = sumarDias(lunesDe(hoyLocal()), 1);
    const d = atletaDeEjemplo(hoy);
    return analizar({ ...d, hoy })
      .ajustes.filter((a) => a.tipo !== "bien")
      .slice(0, 3);
  }, []);
  return (
    <ul className="space-y-3">
      {ajustes.map((a) => (
        <li key={a.id} className="tarjeta p-5">
          <p className="font-semibold">{a.titulo}</p>
          <p className="mt-1.5 text-sm leading-relaxed text-text-muted">{a.porque}</p>
          {a.cambio ? <p className="mt-2 text-sm font-medium text-volt">{a.cambio}</p> : null}
        </li>
      ))}
    </ul>
  );
}
