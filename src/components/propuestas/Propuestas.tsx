"use client";

import { useEffect, useState } from "react";
import { useEnCliente } from "@/lib/cliente";
import { ConceptoCarrera } from "./ConceptoCarrera";
import { ConceptoNormal } from "./ConceptoNormal";
import { ConceptoPapel } from "./ConceptoPapel";
import { ConceptoSemana } from "./ConceptoSemana";
import { ConceptoTemporada } from "./ConceptoTemporada";
import { useCuento, type Cuento } from "./cuento";

// Cinco conceptos distintos para la primera pantalla. No reemplaza la portada: es para elegir.

const CONCEPTOS = [
  {
    id: "a",
    nombre: "Tu semana",
    corto: "Semana",
    que: "La semana como columnas de puntos (1 punto = 100 m). Llega un mal despertar, el martes se achica y cambia de color, y lo que sobra se levanta con su rótulo.",
    contra:
      "Muestra una semana, no la temporada completa, y no cuenta que los ritmos mejoran. Se parece más a un gráfico de app que a una pieza para mirar.",
    Comp: ConceptoSemana,
  },
  {
    id: "b",
    nombre: "Tu normal",
    corto: "Normal",
    que: "Cada mañana es un punto. Las últimas 4 semanas dibujan lo normal para ti; el punto de hoy cae afuera y la sesión cambia.",
    contra:
      "Explica muy bien el porqué de un día, pero no muestra el plan ni lo que llega de Strava. Tres filas de puntos piden leer un poco.",
    Comp: ConceptoNormal,
  },
  {
    id: "c",
    nombre: "Papel contra Umbral",
    corto: "Papel",
    que: "El mismo día, lado a lado: lo que dice un plan bajado de internet (que no cambia) y lo que dice Umbral, con su porqué.",
    contra:
      "Es casi todo texto: se entiende al tiro pero impresiona menos. Y compara contra un PDF que no todos usan (algunos ya tienen app).",
    Comp: ConceptoPapel,
  },
  {
    id: "d",
    nombre: "La carrera",
    corto: "Carrera",
    que: "Dos corredores en una pista: uno con los ritmos del día que empezaste, el otro con los que muestran tus datos de hoy. Al final, la maratón.",
    contra:
      "Cuenta sobre todo la mitad buena (vas más rápido). Puede hacer creer que siempre mejoras: si entrenas menos, los ritmos también bajan.",
    Comp: ConceptoCarrera,
  },
  {
    id: "e",
    nombre: "La temporada",
    corto: "Temporada",
    que: "Las 24 semanas de perfil, como una cordillera de puntos (1 punto = 500 m), con fases, lo corrido encendido y el ajuste de hoy.",
    contra:
      "Es la más parecida a la portada actual, que no gustó. A esta escala el cambio de un día (2,5 km) se ve chico.",
    Comp: ConceptoTemporada,
  },
] as const;

const RECOMENDADA = "a";

export function Propuestas() {
  const enCliente = useEnCliente();
  if (!enCliente) return <div className="min-h-[80vh]" aria-hidden="true" />;
  return <Selector />;
}

function Selector() {
  const cuento = useCuento();
  const [id, setId] = useState<string>(() => {
    const h = window.location.hash.slice(1);
    return CONCEPTOS.some((x) => x.id === h) ? h : "a";
  });
  useEffect(() => {
    history.replaceState(null, "", `#${id}`);
  }, [id]);
  useEffect(() => {
    const alCambiar = () => {
      const h = window.location.hash.slice(1);
      if (CONCEPTOS.some((x) => x.id === h)) setId(h);
    };
    window.addEventListener("hashchange", alCambiar);
    return () => window.removeEventListener("hashchange", alCambiar);
  }, []);
  const i = CONCEPTOS.findIndex((x) => x.id === id);
  const k = CONCEPTOS[i]!;

  return (
    <div className="overflow-x-clip pb-16">
      <div className="sticky top-[var(--header-height)] z-20 border-b border-border bg-bg/90 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-2 py-2 md:px-6">
          <div className="grid grid-cols-5 gap-1 sm:gap-2" role="tablist" aria-label="Propuestas">
            {CONCEPTOS.map((x, j) => (
              <button
                key={x.id}
                type="button"
                role="tab"
                aria-selected={x.id === id}
                onClick={() => {
                  setId(x.id);
                  window.scrollTo({ top: 0 });
                }}
                className="flex min-h-12 flex-col items-center justify-center rounded-xl border border-border-strong px-1 py-1 text-center leading-tight text-text-muted aria-selected:border-text aria-selected:bg-text aria-selected:text-bg"
              >
                <span className="text-[0.7rem] font-semibold tracking-[0.08em] uppercase">
                  {String.fromCharCode(65 + j)}
                  {x.id === RECOMENDADA ? " ★" : ""}
                </span>
                <span className="text-[0.72rem] font-medium sm:hidden">{x.corto}</span>
                <span className="hidden text-sm font-medium sm:inline">{x.nombre}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <h1 className="sr-only">Propuestas para la portada de Umbral</h1>
      <Concepto key={k.id} Comp={k.Comp} cuento={cuento} />

      <div className="mx-auto mt-10 max-w-3xl px-4">
        <div className="tarjeta p-5 sm:p-6">
          <p className="etiqueta">
            Propuesta {String.fromCharCode(65 + i)} de 5
            {k.id === RECOMENDADA ? " · la que recomiendo" : ""}
          </p>
          <p className="mt-2 text-xl font-semibold">{k.nombre}</p>
          <p className="mt-2 leading-relaxed text-text-muted">{k.que}</p>
          <p className="mt-4 text-sm font-semibold text-cuidado">Su contra</p>
          <p className="mt-1 leading-relaxed text-text-muted">{k.contra}</p>
        </div>
        <p className="mt-4 text-center text-sm text-text-subtle">
          Página de prueba para elegir la portada. La portada publicada no cambia hasta que elijas.
        </p>
      </div>
    </div>
  );
}

function Concepto({
  Comp,
  cuento,
}: {
  Comp: (p: { c: Cuento }) => React.ReactNode;
  cuento: Cuento;
}) {
  return <Comp c={cuento} />;
}
