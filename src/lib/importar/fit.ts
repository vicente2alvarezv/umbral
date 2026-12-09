import FitParser from "fit-file-parser";
import type { Actividad } from "@/lib/entreno/tipos";
import { deporteDeTexto, isoLocal, resumirPuntos, type Punto } from "./puntos";

// Archivos .FIT: el formato nativo de Garmin (y de Coros, Wahoo, Suunto…).

type Registro = {
  timestamp?: Date | string;
  heart_rate?: number;
  distance?: number;
  altitude?: number;
  enhanced_altitude?: number;
  position_lat?: number;
  position_long?: number;
};
type SesionFit = {
  sport?: string;
  start_time?: Date | string;
  total_distance?: number;
  total_timer_time?: number;
  avg_heart_rate?: number;
  max_heart_rate?: number;
  total_ascent?: number;
};

export function leerFit(
  datos: ArrayBuffer,
  id: string,
  nombreArchivo: string,
): Promise<Actividad | null> {
  return new Promise((resolve) => {
    const parser = new FitParser({ force: true, speedUnit: "m/s", lengthUnit: "m", mode: "list" });
    parser.parse(
      datos,
      (error: unknown, data: { records?: Registro[]; sessions?: SesionFit[] }) => {
        if (error && !data?.records?.length) return resolve(null);
        const ses = data.sessions?.[0];
        const puntos: Punto[] = (data.records ?? []).map((r) => ({
          t: new Date(r.timestamp ?? NaN).getTime(),
          fc: r.heart_rate,
          dist: r.distance,
          ele: r.enhanced_altitude ?? r.altitude,
          lat: r.position_lat,
          lon: r.position_long,
        }));
        const deporte = deporteDeTexto(ses?.sport);
        const base = resumirPuntos(puntos, {
          id,
          nombre: nombreDeporte(deporte, nombreArchivo),
          deporte,
        });
        if (!base && !ses?.total_timer_time) return resolve(null);
        // Los totales de la sesión (los que calculó el reloj) mandan sobre los de los puntos.
        const inicioMs = ses?.start_time ? new Date(ses.start_time).getTime() : NaN;
        const act: Actividad = {
          ...(base ?? {
            id,
            fuente: "archivo",
            inicio: isoLocal(inicioMs),
            deporte,
            nombre: nombreDeporte(deporte, nombreArchivo),
            distanciaM: 0,
            duracionS: 1,
          }),
          ...(Number.isFinite(inicioMs) ? { inicio: isoLocal(inicioMs) } : {}),
        };
        if (ses?.total_distance) act.distanciaM = Math.round(ses.total_distance);
        if (ses?.total_timer_time) act.duracionS = Math.round(ses.total_timer_time);
        if (ses?.avg_heart_rate) act.fcMedia = Math.round(ses.avg_heart_rate);
        if (ses?.max_heart_rate) act.fcMax = Math.round(ses.max_heart_rate);
        if (ses?.total_ascent) act.desnivelM = Math.round(ses.total_ascent);
        resolve(act);
      },
    );
  });
}

function nombreDeporte(d: Actividad["deporte"], archivo: string): string {
  const base = {
    carrera: "Carrera",
    bici: "Bicicleta",
    natacion: "Natación",
    fuerza: "Fuerza",
    otro: "Actividad",
  }[d];
  return `${base} (${archivo.replace(/\.[^.]+$/, "")})`;
}
