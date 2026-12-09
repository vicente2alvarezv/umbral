import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Cómo funciona" };

const SECCIONES: { titulo: string; texto: string; fuente: string }[] = [
  {
    titulo: "Tus ritmos: el VDOT",
    texto:
      "Con una marca reciente (o tu ritmo cómodo) se calcula tu VDOT, un número que resume tu forma. De ahí salen los ritmos: suave (62 % a 70 % de tu capacidad aeróbica), maratón, umbral (lo que aguantas cerca de una hora, ~88 %) y series (~97,5 %). Las predicciones de carrera usan la misma fórmula, que reproduce las tablas publicadas dentro de 1 %.",
    fuente: "Daniels y Gilbert, Oxygen Power (1979); Daniels, Daniels' Running Formula (2014).",
  },
  {
    titulo: "El plan: cuatro fases",
    texto:
      "Base (kilómetros suaves), construcción (aparecen umbral y series), específico (ritmo y duración de tu carrera) y afinamiento (menos volumen para llegar fresco). El volumen sube como máximo 8 % por semana y cada cuarta semana baja 25 % para asimilar. El afinamiento de maratón baja a 80 %, 60 % y 30 % en las últimas tres semanas.",
    fuente:
      "Bosquet y otros (2007), metaanálisis sobre afinamiento: bajar 41 % a 60 % el volumen en ~2 semanas sin bajar la intensidad.",
  },
  {
    titulo: "Zonas de pulso",
    texto:
      "Cinco zonas por reserva de pulso (la diferencia entre tu máximo y tu reposo). Si no conoces tu máximo, se usa el más alto de tus actividades o 208 − 0,7 × edad.",
    fuente: "Karvonen (1957); Tanaka, Monahan y Seals (2001).",
  },
  {
    titulo: "Carga, estado físico y fatiga",
    texto:
      "Cada entrenamiento suma puntos de carga según cuánto duró y qué tan alto fue tu pulso (100 = una hora a tu umbral). Sin pulso se usa tu ritmo. El estado físico es el promedio de 6 semanas; la fatiga, el de 1 semana; la frescura es la diferencia.",
    fuente: "Banister (1975, 1991), modelo de impulso y respuesta y TRIMP.",
  },
  {
    titulo: "Cuándo frena el entrenador",
    texto:
      "Si tu fatiga de 7 días supera 1,3 veces tu estado físico, el resto de la semana baja 10 %; sobre 1,5 baja 20 % y una sesión fuerte pasa a suave. Ojo: este índice es útil como alerta, pero la evidencia de que predice lesiones está en discusión; por eso es una regla prudente y no la única.",
    fuente:
      "Gabbett (2016), British Journal of Sports Medicine; críticas en Impellizzeri y otros (2020).",
  },
  {
    titulo: "Cómo amaneciste",
    texto:
      "Tu pulso en reposo y tu variabilidad del pulso se comparan con tu propio promedio de 4 semanas, no con una tabla. Pulso 4 o más sobre lo normal, variabilidad bajo lo normal, menos de 6,5 horas de sueño, poca energía o dolor suman señales. Con varias, la sesión fuerte de hoy pasa a suave; con dolor que impide correr, descanso.",
    fuente:
      "Plews y otros (2013): la variabilidad del pulso se interpreta contra la línea base de cada persona.",
  },
  {
    titulo: "Tu forma real, desde tus rodajes",
    texto:
      "Comparando ritmo con pulso en rodajes constantes de 20 a 150 minutos se estima tu VDOT sin necesidad de correr una carrera. Si tus últimas 6 semanas muestran 1,5 puntos más (o 2 menos) que tu plan, los ritmos se rehacen desde esta semana, de a 2 puntos como máximo.",
    fuente:
      "Swain y Leutholtz (1997): el % de reserva de pulso se parece al % de reserva de consumo de oxígeno.",
  },
  {
    titulo: "Lo que no hace",
    texto:
      "No diagnostica ni reemplaza a un médico o kinesiólogo. No sabe del calor, la altura ni el estrés de tu trabajo salvo por lo que muestran tu pulso y tu sueño. Las sesiones que no hiciste no se recuperan amontonándolas: se sigue con el plan.",
    fuente: "",
  },
];

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-6 md:px-6 md:py-10">
      <header className="space-y-3">
        <p className="etiqueta">Cómo funciona</p>
        <h1 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
          Un entrenador que muestra sus cálculos
        </h1>
        <p className="text-lg text-text-muted">
          Cada ajuste de Umbral sale de una regla escrita aquí, con tus números. Nada es una caja
          negra.
        </p>
      </header>
      <ol className="space-y-4">
        {SECCIONES.map((s, i) => (
          <li key={s.titulo} className="tarjeta p-5 sm:p-6">
            <h2 className="flex items-baseline gap-3 text-lg font-semibold">
              <span className="cifra text-sm text-text-subtle">
                {String(i + 1).padStart(2, "0")}
              </span>
              {s.titulo}
            </h2>
            <p className="mt-2 leading-relaxed text-text-muted">{s.texto}</p>
            {s.fuente ? <p className="mt-3 text-xs text-text-subtle">Fuente: {s.fuente}</p> : null}
          </li>
        ))}
      </ol>
      <Link href="/empezar" className="boton boton-volt">
        Crear mi plan
      </Link>
    </div>
  );
}
