import { diaDeIso, sumarDias, type Dia, diasEntre } from "./fechas";
import type { Actividad } from "./tipos";
import type { PulsoBase } from "./zonas";

// Carga de cada entrenamiento en "puntos" comparables: 100 = una hora a ritmo de umbral.
// Con pulso: TRIMP de Banister (1991), normalizado contra una hora en el umbral.
// Sin pulso, corriendo: intensidad = velocidad / velocidad de umbral; carga = horas × intensidad² × 100.
// Sin pulso ni ritmo (fuerza, otro): 45 puntos por hora, un esfuerzo moderado.

function trimp(minutos: number, reserva: number, sexo?: "f" | "m" | "x"): number {
  const r = Math.min(1.05, Math.max(0, reserva));
  const [a, b] = sexo === "f" ? [0.86, 1.67] : [0.64, 1.92];
  return minutos * r * a * Math.exp(b * r);
}

export type DetalleCarga = {
  puntos: number;
  metodo: "pulso" | "ritmo" | "tiempo";
  intensidad: number;
};

export function cargaDe(
  a: Actividad,
  base: PulsoBase,
  velUmbralMs: number,
  sexo?: "f" | "m" | "x",
): DetalleCarga {
  const minutos = a.duracionS / 60;
  if (a.fcMedia) {
    const rango = base.fcMax - base.fcReposo;
    const reserva = (a.fcMedia - base.fcReposo) / rango;
    const reservaUmbral = (base.fcUmbral - base.fcReposo) / rango;
    const puntos = (trimp(minutos, reserva, sexo) / trimp(60, reservaUmbral, sexo)) * 100;
    return { puntos: redondear(puntos), metodo: "pulso", intensidad: reserva / reservaUmbral };
  }
  if (a.deporte === "carrera" && a.distanciaM > 0) {
    const vel = a.distanciaM / a.duracionS;
    // Cada 100 m de subida por kilómetro cuestan como ~10 % más de velocidad (aproximación simple).
    const subida = a.desnivelM ? 1 + (a.desnivelM / (a.distanciaM / 1000) / 100) * 0.1 : 1;
    const intensidad = (vel * subida) / velUmbralMs;
    return {
      puntos: redondear((minutos / 60) * intensidad * intensidad * 100),
      metodo: "ritmo",
      intensidad,
    };
  }
  return { puntos: redondear((minutos / 60) * 45), metodo: "tiempo", intensidad: 0.67 };
}

function redondear(x: number): number {
  return Math.round(x * 10) / 10;
}

export type DiaCarga = {
  dia: Dia;
  carga: number;
  /** Estado físico: promedio de 42 días (lo que vienes construyendo). */
  forma: number;
  /** Fatiga: promedio de 7 días (lo que cargas ahora). */
  fatiga: number;
  /** Frescura = estado físico de ayer − fatiga de ayer. */
  frescura: number;
};

/**
 * Serie diaria de estado físico y fatiga (promedios móviles exponenciales de 42 y 7 días,
 * el modelo de Banister que usan TrainingPeaks y otros). Parte del promedio real de los
 * primeros días con datos, para no mostrar un "cero" falso al principio.
 */
export function serieDeCarga(
  cargas: { dia: Dia; carga: number }[],
  hasta: Dia,
  dias = 120,
): DiaCarga[] {
  const porDia = new Map<Dia, number>();
  for (const c of cargas) porDia.set(c.dia, (porDia.get(c.dia) ?? 0) + c.carga);
  const desde = sumarDias(hasta, -(dias - 1));
  const primero = [...porDia.keys()].sort()[0];
  const ventana: number[] = [];
  if (primero) {
    for (let i = 0; i < 28; i++) ventana.push(porDia.get(sumarDias(primero, i)) ?? 0);
  }
  const inicial = ventana.length ? ventana.reduce((s, x) => s + x, 0) / ventana.length : 0;
  let forma = inicial;
  let fatiga = inicial;
  const inicioCalculo = primero && diasEntre(primero, desde) > 0 ? primero : sumarDias(desde, -42);
  const out: DiaCarga[] = [];
  for (let d = inicioCalculo; diasEntre(d, hasta) >= 0; d = sumarDias(d, 1)) {
    const carga = porDia.get(d) ?? 0;
    const frescura = forma - fatiga;
    forma += (carga - forma) / 42;
    fatiga += (carga - fatiga) / 7;
    if (diasEntre(desde, d) >= 0) {
      out.push({
        dia: d,
        carga,
        forma: redondear(forma),
        fatiga: redondear(fatiga),
        frescura: redondear(frescura),
      });
    }
  }
  return out;
}

export function cargasPorDia(
  actividades: Actividad[],
  base: PulsoBase,
  velUmbralMs: number,
  sexo?: "f" | "m" | "x",
): { dia: Dia; carga: number }[] {
  return actividades.map((a) => ({
    dia: diaDeIso(a.inicio),
    carga: cargaDe(a, base, velUmbralMs, sexo).puntos,
  }));
}

/** Fatiga / estado físico. Entre 0,8 y 1,3 se considera progresión segura (Gabbett, 2016). */
export function razonCarga(d: DiaCarga | undefined): number | null {
  if (!d || d.forma < 5) return null;
  return Math.round((d.fatiga / d.forma) * 100) / 100;
}

/** Cuánto se "despegó" el pulso del ritmo entre la primera y la segunda mitad (%). */
export function desacople(a: Actividad): number | null {
  if (!a.mitades) return null;
  const { vel1, vel2, fc1, fc2 } = a.mitades;
  const e1 = vel1 / fc1;
  const e2 = vel2 / fc2;
  return Math.round(((e1 - e2) / e1) * 1000) / 10;
}
