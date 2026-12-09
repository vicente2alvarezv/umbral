import { Droplets, FileText, ShieldCheck, Stethoscope } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Exámenes de sangre" };

const MARCADORES = [
  [
    "Ferritina y hierro",
    "Con hierro bajo, el mismo ritmo cuesta más pulso y la fatiga no se va. Es frecuente en corredores de fondo.",
  ],
  [
    "Hemoglobina y hematocrito",
    "Transportan el oxígeno: explican por qué un ritmo se siente más pesado.",
  ],
  ["Vitamina D", "Relacionada con huesos y fracturas por estrés, sobre todo en invierno."],
  ["Vitamina B12 y ácido fólico", "Participan en la formación de glóbulos rojos."],
  ["TSH (tiroides)", "Una tiroides lenta se confunde con sobreentrenamiento."],
  ["CK y perfil de recuperación", "Muestran daño muscular después de semanas muy cargadas."],
];

export default function Page() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-6 md:px-6 md:py-10">
      <header className="space-y-3">
        <p className="etiqueta">Pronto · en construcción</p>
        <h1 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
          Tus exámenes de sangre, junto a tu entrenamiento
        </h1>
        <p className="max-w-2xl text-lg text-text-muted">
          Vas a poder subir el PDF o una foto de tus exámenes. Umbral leerá los valores con
          inteligencia artificial y te mostrará cuáles importan para correr, cómo se cruzan con tu
          fatiga y tu pulso, y qué conversar con tu médico.
        </p>
      </header>

      <section className="tarjeta p-5 sm:p-6" aria-labelledby="t-como">
        <h2 id="t-como" className="font-semibold">
          Cómo va a funcionar
        </h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3">
          {[
            [FileText, "Subes tu examen", "PDF o foto, del laboratorio que sea."],
            [
              Droplets,
              "Se leen tus valores",
              "Cada marcador con su rango de referencia del mismo examen.",
            ],
            [
              Stethoscope,
              "Se cruzan con tu plan",
              "Por ejemplo: ferritina baja + pulso alto en rodajes suaves = un tema para tu médico.",
            ],
          ].map(([Icono, t, d]) => {
            const I = Icono as typeof FileText;
            return (
              <li key={t as string} className="space-y-2">
                <I aria-hidden="true" className="size-5 text-volt" />
                <p className="font-semibold">{t as string}</p>
                <p className="text-sm text-text-muted">{d as string}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="t-marcadores" className="space-y-3">
        <h2 id="t-marcadores" className="font-semibold">
          Lo que más importa para un corredor
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {MARCADORES.map(([t, d]) => (
            <li key={t} className="tarjeta p-4">
              <p className="font-semibold">{t}</p>
              <p className="mt-1 text-sm text-text-muted">{d}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex gap-3 rounded-2xl border border-border bg-surface-2 p-5 text-sm text-text-muted">
        <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-ok" />
        <p>
          Los exámenes son datos de salud sensibles (Ley 21.719 de protección de datos personales).
          Se van a guardar solo con tu permiso explícito, se podrán borrar en un toque y nunca
          reemplazarán la opinión de un médico: Umbral te ayuda a entender y a preguntar, no
          diagnostica.
        </p>
      </section>

      <Link href="/hoy" className="boton boton-borde">
        Volver a mi plan
      </Link>
    </div>
  );
}
