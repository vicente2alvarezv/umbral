import type { Actividad } from "@/lib/entreno/tipos";
import { deporteDeTexto, resumirPuntos, type Punto } from "./puntos";

// GPX (Garmin, Strava, Coros, Suunto…) y TCX (Garmin Training Center).
// Se leen con el DOMParser del navegador: el archivo nunca sale de tu equipo.

function hijos(el: Element, nombre: string): Element[] {
  return Array.from(el.getElementsByTagNameNS("*", nombre));
}
function texto(el: Element | undefined, nombre: string): string | undefined {
  if (!el) return undefined;
  return hijos(el, nombre)[0]?.textContent?.trim() || undefined;
}
function num(x: string | undefined): number | undefined {
  if (x == null) return undefined;
  const n = Number(x);
  return Number.isFinite(n) ? n : undefined;
}

export function leerGpx(xml: string, id: string): Actividad | null {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.getElementsByTagName("parsererror").length) return null;
  const trk = hijos(doc.documentElement, "trk")[0];
  const nombre = texto(trk, "name") ?? "Actividad importada";
  const tipo = texto(trk, "type");
  const puntos: Punto[] = hijos(doc.documentElement, "trkpt").map((p) => ({
    t: Date.parse(texto(p, "time") ?? ""),
    lat: num(p.getAttribute("lat") ?? undefined),
    lon: num(p.getAttribute("lon") ?? undefined),
    ele: num(texto(p, "ele")),
    // Garmin guarda el pulso en <gpxtpx:hr>, otros en <ns3:hr> o <hr>.
    fc: num(texto(p, "hr")),
  }));
  return resumirPuntos(puntos, { id, nombre, deporte: deporteDeTexto(tipo ?? nombre) });
}

export function leerTcx(xml: string, id: string): Actividad | null {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.getElementsByTagName("parsererror").length) return null;
  const act = hijos(doc.documentElement, "Activity")[0];
  const deporte = deporteDeTexto(act?.getAttribute("Sport") ?? undefined);
  const puntos: Punto[] = hijos(doc.documentElement, "Trackpoint").map((p) => {
    const pos = hijos(p, "Position")[0];
    const fcEl = hijos(p, "HeartRateBpm")[0];
    return {
      t: Date.parse(texto(p, "Time") ?? ""),
      lat: num(texto(pos, "LatitudeDegrees")),
      lon: num(texto(pos, "LongitudeDegrees")),
      ele: num(texto(p, "AltitudeMeters")),
      dist: num(texto(p, "DistanceMeters")),
      fc: num(texto(fcEl, "Value")),
    };
  });
  const nombre =
    texto(act, "Notes") ?? (deporte === "carrera" ? "Carrera importada" : "Actividad importada");
  return resumirPuntos(puntos, { id, nombre, deporte });
}
