"use client";

import { useAnalisis } from "@/lib/almacen";
import { AvisoEjemplo, Cargando, ConDatos } from "./ConDatos";
import { ListaActividades } from "./ListaActividades";
import { PanelHoy } from "./PanelHoy";
import { PlanCompleto } from "./PlanCompleto";

export function VistaHoy() {
  return <ConDatos>{(e, a) => <PanelHoy estado={e} analisis={a} />}</ConDatos>;
}

export function VistaPlan() {
  return <ConDatos>{(_e, a) => <PlanCompleto analisis={a} />}</ConDatos>;
}

/** Las actividades se muestran aunque todavía no haya un plan. */
export function VistaActividades() {
  const { estado, analisis } = useAnalisis();
  if (!estado) return <Cargando />;
  return (
    <>
      {estado.modo === "ejemplo" ? <AvisoEjemplo /> : null}
      <ListaActividades estado={estado} analisis={analisis} />
    </>
  );
}
