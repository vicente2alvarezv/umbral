import type { Actividad, Deporte } from "@/lib/entreno/tipos";

// Un recorrido como lista de puntos (de un GPX, TCX o FIT) se resume en una actividad.

export type Punto = {
  t: number; // ms
  lat?: number;
  lon?: number;
  ele?: number;
  fc?: number;
  /** Distancia acumulada (m), si el archivo la trae. */
  dist?: number;
};

const R = 6_371_000;
function haversine(a: Punto, b: Punto): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat! - a.lat!) * rad;
  const dLon = (b.lon! - a.lon!) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat! * rad) * Math.cos(b.lat! * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Hora local "AAAA-MM-DDTHH:MM:SS" de un instante (en la zona del navegador). */
export function isoLocal(ms: number): string {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export function resumirPuntos(
  puntos: Punto[],
  meta: { id: string; nombre: string; deporte: Deporte },
): Actividad | null {
  const ps = puntos.filter((p) => Number.isFinite(p.t)).sort((a, b) => a.t - b.t);
  if (ps.length < 2) return null;
  // Distancia acumulada: la del archivo o calculada con las coordenadas.
  const acum: number[] = [0];
  for (let i = 1; i < ps.length; i++) {
    const a = ps[i - 1]!;
    const b = ps[i]!;
    let d = 0;
    if (a.dist != null && b.dist != null) d = Math.max(0, b.dist - a.dist);
    else if (a.lat != null && b.lat != null && a.lon != null && b.lon != null) d = haversine(a, b);
    acum.push(acum[i - 1]! + d);
  }
  // Tiempo en movimiento: se descuentan las pausas (más de 10 s con menos de 0,5 m/s).
  let mov = 0;
  let subida = 0;
  for (let i = 1; i < ps.length; i++) {
    const dt = (ps[i]!.t - ps[i - 1]!.t) / 1000;
    const dd = acum[i]! - acum[i - 1]!;
    if (dt > 0 && !(dt > 10 && dd / dt < 0.5)) mov += dt;
    const e1 = ps[i - 1]!.ele;
    const e2 = ps[i]!.ele;
    if (e1 != null && e2 != null && e2 > e1) subida += e2 - e1;
  }
  const distanciaM = acum[acum.length - 1]!;
  const duracionS = mov || (ps[ps.length - 1]!.t - ps[0]!.t) / 1000;
  if (duracionS <= 0) return null;
  const conFc = ps.filter((p) => p.fc && p.fc > 30);
  const fcMedia = conFc.length ? conFc.reduce((s, p) => s + p.fc!, 0) / conFc.length : undefined;
  const fcMax = conFc.length ? Math.max(...conFc.map((p) => p.fc!)) : undefined;

  // Mitades por distancia: ritmo y pulso de cada una.
  let mitades: Actividad["mitades"];
  if (conFc.length > 20 && distanciaM > 2000) {
    const medio = distanciaM / 2;
    const iMedio = acum.findIndex((d) => d >= medio);
    const tramo = (desde: number, hasta: number) => {
      const fcs = ps
        .slice(desde, hasta + 1)
        .filter((p) => p.fc)
        .map((p) => p.fc!);
      const t = (ps[hasta]!.t - ps[desde]!.t) / 1000;
      return {
        vel: (acum[hasta]! - acum[desde]!) / t,
        fc: fcs.reduce((s, x) => s + x, 0) / Math.max(1, fcs.length),
      };
    };
    if (iMedio > 0 && iMedio < ps.length - 1) {
      const a = tramo(0, iMedio);
      const b = tramo(iMedio, ps.length - 1);
      if (a.vel > 0 && b.vel > 0 && a.fc > 0 && b.fc > 0)
        mitades = { vel1: a.vel, vel2: b.vel, fc1: a.fc, fc2: b.fc };
    }
  }
  return {
    id: meta.id,
    fuente: "archivo",
    inicio: isoLocal(ps[0]!.t),
    deporte: meta.deporte,
    nombre: meta.nombre,
    distanciaM: Math.round(distanciaM),
    duracionS: Math.round(duracionS),
    desnivelM: subida ? Math.round(subida) : undefined,
    fcMedia: fcMedia ? Math.round(fcMedia) : undefined,
    fcMax: fcMax ? Math.round(fcMax) : undefined,
    mitades,
  };
}

export function deporteDeTexto(txt: string | undefined): Deporte {
  const t = (txt ?? "").toLowerCase();
  if (/run|trail|carrera|correr|treadmill/.test(t)) return "carrera";
  if (/bik|cycl|ride|bici/.test(t)) return "bici";
  if (/swim|nata/.test(t)) return "natacion";
  if (/strength|weight|fuerza|training/.test(t)) return "fuerza";
  return t ? "otro" : "carrera";
}
