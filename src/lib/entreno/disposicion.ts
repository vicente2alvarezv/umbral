import { diasEntre, type Dia } from "./fechas";
import type { Chequeo } from "./tipos";
import type { DiaCarga } from "./carga";

// "¿Cómo estoy hoy?": compara el registro de la mañana con tu propia línea base de 4 semanas.
// No hay un número mágico universal: lo que importa es cuánto te alejas de lo normal para ti.

export type Nivel = "listo" | "suave" | "descanso";

export type Senal = { texto: string; peso: number };

export type Disposicion = {
  nivel: Nivel;
  titulo: string;
  senales: Senal[];
  /** Qué hacer con el entrenamiento de hoy. */
  consejo: string;
  /** ¿Hay registro de hoy? */
  conRegistro: boolean;
};

function media(xs: number[]) {
  return xs.reduce((s, x) => s + x, 0) / xs.length;
}
function desviacion(xs: number[]) {
  const m = media(xs);
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, xs.length - 1));
}

export function disposicionDe(chequeos: Chequeo[], hoy: Dia, carga?: DiaCarga): Disposicion {
  const deHoy = chequeos.find((c) => c.fecha === hoy);
  const previos = chequeos.filter((c) => {
    const d = diasEntre(c.fecha, hoy);
    return d > 0 && d <= 28;
  });
  const senales: Senal[] = [];

  if (deHoy?.fcReposo != null) {
    const base = previos.map((c) => c.fcReposo).filter((x): x is number => x != null);
    if (base.length >= 4) {
      const dif = Math.round(deHoy.fcReposo - media(base));
      if (dif >= 7)
        senales.push({
          texto: `Tu pulso en reposo está ${dif} más alto que tu normal (${Math.round(media(base))})`,
          peso: -2,
        });
      else if (dif >= 4)
        senales.push({ texto: `Tu pulso en reposo está ${dif} más alto que tu normal`, peso: -1 });
      else if (dif <= 1) senales.push({ texto: "Pulso en reposo normal", peso: 0 });
    }
  }
  if (deHoy?.vfc != null) {
    const base = previos
      .map((c) => c.vfc)
      .filter((x): x is number => x != null)
      .map(Math.log);
    if (base.length >= 5) {
      const z = (Math.log(deHoy.vfc) - media(base)) / Math.max(0.05, desviacion(base));
      if (z < -1.5)
        senales.push({
          texto: "Tu variabilidad del pulso está muy por debajo de lo normal",
          peso: -2,
        });
      else if (z < -0.75)
        senales.push({ texto: "Tu variabilidad del pulso está algo baja", peso: -1 });
      else senales.push({ texto: "Variabilidad del pulso normal", peso: 0 });
    }
  }
  if (deHoy?.sueno != null) {
    const h = deHoy.sueno.toLocaleString("es-CL", { maximumFractionDigits: 1 });
    if (deHoy.sueno < 5.5) senales.push({ texto: `Dormiste ${h} horas`, peso: -2 });
    else if (deHoy.sueno < 6.5) senales.push({ texto: `Dormiste ${h} horas`, peso: -1 });
  }
  if (deHoy?.energia != null && deHoy.energia <= 2)
    senales.push({
      texto: deHoy.energia === 1 ? "Te sientes sin energía" : "Te sientes con poca energía",
      peso: deHoy.energia === 1 ? -2 : -1,
    });
  if (deHoy?.dolor != null && deHoy.dolor >= 2)
    senales.push({
      texto:
        deHoy.dolor === 3
          ? "Tienes un dolor que no te deja correr"
          : "Tienes una molestia que se nota al correr",
      peso: deHoy.dolor === 3 ? -9 : -2,
    });
  if (carga && carga.forma >= 10 && carga.frescura < -0.4 * carga.forma)
    senales.push({ texto: "Vienes con mucha fatiga acumulada esta semana", peso: -1 });

  const total = senales.reduce((s, x) => s + x.peso, 0);
  const conDolor = (deHoy?.dolor ?? 0) >= 3;
  const nivel: Nivel = conDolor || total <= -4 ? "descanso" : total <= -2 ? "suave" : "listo";
  const titulo =
    nivel === "listo"
      ? "Listo para entrenar"
      : nivel === "suave"
        ? "Hoy, con cuidado"
        : "Hoy toca descansar";
  const consejo = conDolor
    ? "No corras hoy. Si el dolor sigue mañana o empeora, consulta a un kinesiólogo o médico."
    : nivel === "descanso"
      ? "Descansa o camina 30 minutos. Tu cuerpo está pidiendo recuperarse y una sesión dura hoy rinde poco."
      : nivel === "suave"
        ? "Si hoy tocaba una sesión fuerte, cámbiala por un trote suave y más corto. Lo fuerte se mueve, no se acumula."
        : deHoy
          ? "Haz la sesión tal como está."
          : "Registra cómo amaneciste (pulso, sueño, energía) para afinar el consejo de hoy.";
  return { nivel, titulo, senales, consejo, conRegistro: Boolean(deHoy) };
}
