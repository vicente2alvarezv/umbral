import {
  BedDouble,
  Droplets,
  Gauge,
  HeartPulse,
  LineChart,
  Link2,
  ListChecks,
  ShieldCheck,
  Sparkles,
  Watch,
} from "lucide-react";
import Link from "next/link";
import { AjustesEjemplo } from "@/components/portada/AjustesEjemplo";
import { BotonesPortada } from "@/components/portada/BotonesPortada";
import { Reorganiza } from "@/components/portada/Reorganiza";

const PASOS = [
  {
    Icono: ListChecks,
    t: "Dices qué quieres correr",
    d: "5K, 10K, media o maratón, la fecha y cuánto corres hoy. En un minuto tienes tus ritmos y las semanas hasta la carrera.",
  },
  {
    Icono: Link2,
    t: "Conectas tus datos",
    d: "Strava (y con él tu Garmin, Coros o Apple Watch) o los archivos de tu reloj. Cada mañana, cómo amaneciste: pulso, sueño, energía.",
  },
  {
    Icono: Sparkles,
    t: "Tu plan se ajusta solo",
    d: "Si vienes cansado, baja. Si estás más en forma, tus ritmos se aceleran. Cada cambio te dice por qué, con tus números.",
  },
];

const MIRA = [
  {
    Icono: HeartPulse,
    t: "Pulso y ritmo de cada carrera",
    d: "Para saber en qué zona entrenaste de verdad y cómo va tu forma.",
  },
  {
    Icono: Gauge,
    t: "Carga, estado físico y fatiga",
    d: "Cuánto te cansa cada sesión y si estás subiendo demasiado rápido.",
  },
  {
    Icono: Watch,
    t: "Pulso en reposo y variabilidad",
    d: "Comparados con tu propio promedio: la señal más temprana de que algo anda raro.",
  },
  {
    Icono: BedDouble,
    t: "Sueño, energía y dolores",
    d: "Diez segundos cada mañana que cambian la sesión del día.",
  },
  {
    Icono: LineChart,
    t: "Si tu pulso se despega",
    d: "En los fondos, cuánto sube el pulso al final a igual ritmo: tu base aeróbica.",
  },
  {
    Icono: ListChecks,
    t: "Lo que hiciste y lo que no",
    d: "Las sesiones saltadas no se amontonan; el volumen vuelve a subir de a poco.",
  },
];

export default function Home() {
  return (
    <div className="overflow-x-clip">
      <section className="relative">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[70vh] bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(212,255,58,0.08),transparent_70%)]"
          aria-hidden="true"
        />
        <div className="relative mx-auto grid max-w-6xl gap-6 px-4 pt-8 pb-6 [grid-template-areas:'t'_'v'_'x'] sm:pt-14 md:px-6 lg:grid-cols-[1fr_1.05fr] lg:gap-x-16 lg:gap-y-8 lg:[grid-template-areas:'t_v'_'x_v']">
          <div className="[grid-area:t] lg:self-end">
            <p className="etiqueta">Entrenador personal para correr</p>
            <h1 className="mt-4 text-[2.35rem] leading-[1.05] font-semibold tracking-[-0.045em] sm:text-6xl">
              ¿Un mal día? Tu semana se reorganiza sola
            </h1>
          </div>
          <div className="[grid-area:v] lg:self-center">
            <Reorganiza />
          </div>
          <div className="[grid-area:x] lg:self-start">
            <p className="max-w-xl text-lg leading-relaxed text-text-muted">
              ¿No pudiste entrenar? ¿Amaneciste mal? Umbral tacha lo que no fue y reorganiza los
              días que vienen, tu semana y tu mes, para que pierdas lo mínimo. Sin culpa y sin
              amontonar sesiones.
            </p>
            <div className="mt-7">
              <BotonesPortada />
            </div>
          </div>
        </div>
      </section>

      <section
        id="como-funciona"
        className="mx-auto max-w-6xl px-4 py-20 md:px-6"
        aria-labelledby="t-como"
      >
        <h2 id="t-como" className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
          Así trabaja tu entrenador
        </h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {PASOS.map(({ Icono, t, d }, i) => (
            <li key={t} className="tarjeta p-6">
              <div className="flex items-center justify-between">
                <Icono aria-hidden="true" className="size-6 text-volt" />
                <span className="cifra text-sm text-text-subtle">0{i + 1}</span>
              </div>
              <p className="mt-5 text-lg font-semibold">{t}</p>
              <p className="mt-2 leading-relaxed text-text-muted">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y border-border bg-surface/50" aria-labelledby="t-ajusta">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 md:grid-cols-[1fr_1.1fr] md:px-6">
          <div>
            <p className="etiqueta">Ajustes de verdad, no un PDF</p>
            <h2
              id="t-ajusta"
              className="mt-3 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl"
            >
              Esto es lo que Umbral le dice hoy a su atleta de ejemplo
            </h2>
            <p className="mt-4 leading-relaxed text-text-muted">
              Un plan de internet no sabe que dormiste mal ni que vienes más en forma. Umbral sí, y
              cada cambio viene con su razón para que aprendas a leer tu cuerpo.
            </p>
            <Link
              href="/metodologia"
              className="mt-6 inline-flex min-h-11 items-center font-semibold text-volt hover:underline"
            >
              Ver las reglas y sus fuentes
            </Link>
          </div>
          <AjustesEjemplo />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20 md:px-6" aria-labelledby="t-mira">
        <h2 id="t-mira" className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
          Lo que mira cada día
        </h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MIRA.map(({ Icono, t, d }) => (
            <li key={t} className="flex gap-4 rounded-2xl border border-border p-5">
              <Icono aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-volt" />
              <div>
                <p className="font-semibold">{t}</p>
                <p className="mt-1 text-sm leading-relaxed text-text-muted">{d}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-20 md:grid-cols-2 md:px-6">
        <Link
          href="/examenes"
          className="tarjeta group block p-6 transition-colors hover:border-border-strong"
        >
          <Droplets aria-hidden="true" className="size-6 text-volt" />
          <p className="etiqueta mt-5">Pronto</p>
          <p className="mt-1 text-xl font-semibold">
            Tus exámenes de sangre, junto a tu entrenamiento
          </p>
          <p className="mt-2 text-text-muted">
            Sube tus exámenes y Umbral te muestra qué valores importan para correr (ferritina,
            hemoglobina, vitamina D) y cómo se cruzan con tu fatiga.
          </p>
        </Link>
        <div className="tarjeta p-6">
          <ShieldCheck aria-hidden="true" className="size-6 text-ok" />
          <p className="mt-5 text-xl font-semibold">Tus datos de salud se quedan contigo</p>
          <p className="mt-2 text-text-muted">
            Sin cuentas ni base de datos: tu plan y tus registros viven en tu navegador, y los
            archivos de tu reloj se leen en tu equipo. Umbral es una guía de entrenamiento, no un
            consejo médico.
          </p>
        </div>
      </section>

      <section className="border-t border-border">
        <div className="mx-auto flex max-w-4xl flex-col items-center px-4 py-20 text-center">
          <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-5xl">
            ¿Cuál es tu próxima carrera?
          </h2>
          <p className="mt-4 max-w-xl text-lg text-text-muted">
            Tres preguntas y tu plan queda listo. Gratis.
          </p>
          <div className="mt-8">
            <BotonesPortada />
          </div>
        </div>
      </section>
    </div>
  );
}
