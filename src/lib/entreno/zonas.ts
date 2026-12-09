import type { Actividad, Chequeo, Perfil } from "./tipos";

// Zonas de pulso por reserva (Karvonen): lo que separa reposo de máximo se divide en 5.

export type Zona = { n: number; nombre: string; desde: number; hasta: number; para: string };

const LIMITES = [0.5, 0.6, 0.7, 0.8, 0.9, 1];
const NOMBRES = ["Recuperación", "Suave", "Moderado", "Umbral", "Máximo"];
const PARA = [
  "Soltar las piernas",
  "Donde se construye la base",
  "Ritmo de maratón",
  "Ritmo de una hora a tope",
  "Series cortas",
];

export type PulsoBase = { fcMax: number; fcReposo: number; fcUmbral: number; estimado: string[] };

/** Pulso máximo, en reposo y de umbral: lo que dio la persona o, si falta, lo que dicen sus datos. */
export function pulsoBase(
  perfil: Perfil,
  actividades: Actividad[],
  chequeos: Chequeo[],
): PulsoBase {
  const estimado: string[] = [];
  let fcMax = perfil.fcMax;
  if (!fcMax) {
    // El más alto registrado, salvo que sea un salto aislado del sensor (8+ ppm sobre el segundo).
    const altos = actividades
      .map((a) => a.fcMax ?? 0)
      .filter((x) => x > 0)
      .sort((a, b) => b - a);
    const observado = altos.length >= 2 && altos[0]! - altos[1]! > 8 ? altos[1]! : (altos[0] ?? 0);
    if (observado >= 150) {
      fcMax = Math.round(observado);
      estimado.push(`pulso máximo: el más alto de tus actividades (${fcMax})`);
    } else if (perfil.edad) {
      // Tanaka, Monahan y Seals (2001): 208 − 0,7 × edad.
      fcMax = Math.round(208 - 0.7 * perfil.edad);
      estimado.push(`pulso máximo: 208 − 0,7 × edad (${fcMax})`);
    } else {
      fcMax = 185;
      estimado.push("pulso máximo: 185 por defecto (ponlo en tu perfil)");
    }
  }
  let fcReposo = perfil.fcReposo;
  if (!fcReposo) {
    const valores = chequeos
      .map((c) => c.fcReposo)
      .filter((x): x is number => x != null)
      .slice(-14);
    if (valores.length >= 3) {
      fcReposo = Math.round(mediana(valores));
      estimado.push(`pulso en reposo: mediana de tus registros (${fcReposo})`);
    } else {
      fcReposo = 60;
      estimado.push("pulso en reposo: 60 por defecto (regístralo al despertar)");
    }
  }
  const fcUmbral = perfil.fcUmbral ?? Math.round(fcReposo + 0.85 * (fcMax - fcReposo));
  return { fcMax, fcReposo, fcUmbral, estimado };
}

export function zonasDePulso(base: PulsoBase): Zona[] {
  const r = base.fcMax - base.fcReposo;
  return NOMBRES.map((nombre, i) => ({
    n: i + 1,
    nombre,
    desde: Math.round(base.fcReposo + LIMITES[i]! * r),
    hasta: Math.round(base.fcReposo + LIMITES[i + 1]! * r),
    para: PARA[i]!,
  }));
}

export function zonaDe(fc: number, zonas: Zona[]): number {
  for (let i = zonas.length - 1; i >= 0; i--) if (fc >= zonas[i]!.desde) return zonas[i]!.n;
  return 1;
}

export function mediana(xs: number[]): number {
  const o = [...xs].sort((a, b) => a - b);
  const m = Math.floor(o.length / 2);
  return o.length % 2 ? o[m]! : (o[m - 1]! + o[m]!) / 2;
}
