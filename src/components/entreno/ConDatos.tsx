"use client";

import { FlaskConical, X } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { activarEjemplo, useAnalisis, type Estado } from "@/lib/almacen";
import type { Analisis } from "@/lib/entreno/ajustes";

/** Aviso fijo mientras se mira el atleta de ejemplo: los datos son inventados. */
export function AvisoEjemplo() {
  return (
    <div className="mb-5 flex items-start gap-3 rounded-2xl border border-cuidado/30 bg-cuidado-soft px-4 py-3 text-sm">
      <FlaskConical aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-cuidado" />
      <p className="flex-1 text-text">
        <strong className="font-semibold">Atleta de ejemplo.</strong> Datos inventados para mostrar
        cómo trabaja Umbral.{" "}
        <Link
          href="/empezar"
          className="font-semibold text-volt underline-offset-4 hover:underline"
        >
          Crear mi plan
        </Link>
      </p>
      <button
        type="button"
        onClick={() => activarEjemplo(false)}
        className="-m-2 flex size-10 shrink-0 items-center justify-center rounded-full text-text-muted hover:text-text"
        aria-label="Salir del ejemplo"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}

export function SinPlan({ titulo = "Todavía no tienes un plan" }: { titulo?: string }) {
  return (
    <div className="tarjeta mx-auto max-w-xl p-6 text-center sm:p-8">
      <h1 className="text-2xl font-semibold tracking-tight">{titulo}</h1>
      <p className="mt-3 text-text-muted">
        Cuéntale a Umbral qué carrera quieres correr y cuánto corres hoy. En un minuto tienes tu
        plan, y desde ahí se ajusta con lo que corres.
      </p>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <Link href="/empezar" className="boton boton-volt">
          Crear mi plan
        </Link>
        <button type="button" className="boton boton-borde" onClick={() => activarEjemplo(true)}>
          Ver un atleta de ejemplo
        </button>
      </div>
    </div>
  );
}

export function Cargando() {
  return (
    <p className="py-16 text-center text-text-muted" role="status">
      Leyendo tus datos de este navegador…
    </p>
  );
}

/** Lee los datos del navegador y muestra el contenido solo cuando hay un plan. */
export function ConDatos({
  children,
  sinPlan,
}: {
  children: (estado: Estado, analisis: Analisis) => ReactNode;
  sinPlan?: ReactNode;
}) {
  const { estado, analisis } = useAnalisis();
  if (!estado) return <Cargando />;
  if (!analisis) return <>{sinPlan ?? <SinPlan />}</>;
  return (
    <>
      {estado.modo === "ejemplo" ? <AvisoEjemplo /> : null}
      {children(estado, analisis)}
    </>
  );
}
