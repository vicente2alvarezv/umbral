"use client";

import { useState } from "react";
import { guardarChequeo } from "@/lib/almacen";
import { hoyLocal } from "@/lib/entreno/fechas";
import type { Chequeo as TChequeo } from "@/lib/entreno/tipos";

const ENERGIA = ["Sin energía", "Baja", "Normal", "Buena", "Excelente"];
const DOLOR = ["Nada", "Molestia leve", "Molesta al correr", "No puedo correr"];

function Opciones({
  nombre,
  opciones,
  valor,
  alCambiar,
  base = 0,
}: {
  nombre: string;
  opciones: string[];
  valor: number | undefined;
  alCambiar: (v: number) => void;
  base?: number;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm text-text-muted">{nombre}</legend>
      <div className="flex flex-wrap gap-2">
        {opciones.map((o, k) => (
          <button
            key={o}
            type="button"
            aria-pressed={valor === k + base}
            onClick={() => alCambiar(k + base)}
            className="min-h-10 rounded-full border border-border-strong bg-surface-2 px-3.5 text-sm text-text-muted transition-colors aria-pressed:border-volt aria-pressed:bg-volt aria-pressed:font-semibold aria-pressed:text-volt-ink"
          >
            {o}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Numero({
  id,
  etiqueta,
  ayuda,
  valor,
  alCambiar,
}: {
  id: string;
  etiqueta: string;
  ayuda: string;
  valor: string;
  alCambiar: (v: string) => void;
}) {
  // Texto con teclado numérico (no type="number"): así se acepta "7,5" con coma decimal.
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm text-text-muted">
        {etiqueta}
      </label>
      <input
        id={id}
        className="campo cifra"
        inputMode="decimal"
        type="text"
        autoComplete="off"
        value={valor}
        onChange={(e) => alCambiar(e.target.value)}
      />
      <p className="mt-1 text-xs text-text-subtle">{ayuda}</p>
    </div>
  );
}

export function FormularioChequeo({
  inicial,
  soloLectura = false,
  alGuardar,
}: {
  inicial?: TChequeo;
  soloLectura?: boolean;
  alGuardar?: () => void;
}) {
  const [fc, setFc] = useState(inicial?.fcReposo?.toString() ?? "");
  const [vfc, setVfc] = useState(inicial?.vfc?.toString() ?? "");
  const [sueno, setSueno] = useState(inicial?.sueno?.toString() ?? "");
  const [energia, setEnergia] = useState<number | undefined>(inicial?.energia);
  const [dolor, setDolor] = useState<number | undefined>(inicial?.dolor);
  const [aviso, setAviso] = useState<string | null>(null);

  const leer = (x: string, min: number, max: number) => {
    const n = Number(x.replace(",", "."));
    return x.trim() && Number.isFinite(n) && n >= min && n <= max ? n : undefined;
  };

  const guardar = (e: React.FormEvent) => {
    e.preventDefault();
    if (soloLectura) {
      setAviso("En el atleta de ejemplo no se guarda nada. Crea tu plan para registrar lo tuyo.");
      return;
    }
    const c: TChequeo = {
      fecha: hoyLocal(),
      fcReposo: leer(fc, 25, 130),
      vfc: leer(vfc, 5, 250),
      sueno: leer(sueno, 0, 16),
      energia: energia,
      dolor: dolor,
    };
    if (Object.values(c).filter((v) => v !== undefined).length <= 1) {
      setAviso("Completa al menos un dato.");
      return;
    }
    guardarChequeo(c);
    setAviso("Guardado. El plan de hoy ya considera cómo amaneciste.");
    alGuardar?.();
  };

  return (
    <form onSubmit={guardar} className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Numero
          id="fc"
          etiqueta="Pulso en reposo"
          ayuda="Al despertar, en ppm"
          valor={fc}
          alCambiar={setFc}
        />
        <Numero
          id="sueno"
          etiqueta="Horas de sueño"
          ayuda="Por ejemplo 7,5"
          valor={sueno}
          alCambiar={setSueno}
        />
        <Numero
          id="vfc"
          etiqueta="VFC (opcional)"
          ayuda="Variabilidad del pulso de tu reloj, en ms"
          valor={vfc}
          alCambiar={setVfc}
        />
      </div>
      <Opciones
        nombre="¿Cómo está tu energía?"
        opciones={ENERGIA}
        valor={energia}
        alCambiar={setEnergia}
        base={1}
      />
      <Opciones nombre="¿Algún dolor?" opciones={DOLOR} valor={dolor} alCambiar={setDolor} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="boton boton-volt">
          Guardar cómo amanecí
        </button>
        {aviso ? (
          <p className="text-sm text-text-muted" role="status">
            {aviso}
          </p>
        ) : null}
      </div>
    </form>
  );
}
