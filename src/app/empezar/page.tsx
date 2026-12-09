import type { Metadata } from "next";
import { Empezar } from "@/components/entreno/Empezar";

export const metadata: Metadata = { title: "Crear mi plan" };

export default function Page() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 md:px-6 md:py-10">
      <header className="mb-6 space-y-2">
        <p className="etiqueta">Crear mi plan</p>
        <h1 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
          Tres preguntas y tienes tu plan
        </h1>
        <p className="max-w-2xl text-text-muted">
          Con esto Umbral calcula tus ritmos y arma las semanas hasta tu carrera. Después, cada
          entrenamiento que sumes lo va ajustando.
        </p>
      </header>
      <Empezar />
    </div>
  );
}
