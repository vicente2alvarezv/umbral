import type { Actividad } from "@/lib/entreno/tipos";
import { leerFit } from "./fit";
import { leerGpx, leerTcx } from "./xml";

// Importa lo que exporta Garmin Connect ("Exportar original" da un .zip con un .fit),
// Strava ("Exportar GPX") u otros relojes. Todo se procesa en el navegador.

export type ResultadoImportar = { actividades: Actividad[]; errores: string[] };

async function huella(datos: ArrayBuffer): Promise<string> {
  const h = await crypto.subtle.digest("SHA-256", datos);
  return Array.from(new Uint8Array(h).slice(0, 8), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Entradas de un .zip (sin librerías: cabeceras locales + DecompressionStream). */
export async function abrirZip(
  datos: ArrayBuffer,
): Promise<{ nombre: string; datos: ArrayBuffer }[]> {
  const v = new DataView(datos);
  const out: { nombre: string; datos: ArrayBuffer }[] = [];
  let i = 0;
  while (i + 30 <= v.byteLength && v.getUint32(i, true) === 0x04034b50) {
    const flags = v.getUint16(i + 6, true);
    const metodo = v.getUint16(i + 8, true);
    let tamComp = v.getUint32(i + 18, true);
    const largoNombre = v.getUint16(i + 26, true);
    const largoExtra = v.getUint16(i + 28, true);
    const nombre = new TextDecoder().decode(new Uint8Array(datos, i + 30, largoNombre));
    const inicio = i + 30 + largoNombre + largoExtra;
    if (flags & 0x08 && tamComp === 0) {
      // Tamaño al final (descriptor): se busca la siguiente cabecera.
      let j = inicio;
      while (j + 4 <= v.byteLength && v.getUint32(j, true) !== 0x08074b50) j++;
      tamComp = j - inicio;
    }
    const comp = datos.slice(inicio, inicio + tamComp);
    if (!nombre.endsWith("/")) {
      if (metodo === 0) out.push({ nombre, datos: comp });
      else if (metodo === 8) {
        const flujo = new Blob([comp]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
        out.push({ nombre, datos: await new Response(flujo).arrayBuffer() });
      }
    }
    i = inicio + tamComp;
    if (flags & 0x08) i += v.getUint32(i, true) === 0x08074b50 ? 16 : 12;
  }
  return out;
}

async function leerUno(nombre: string, datos: ArrayBuffer): Promise<Actividad[]> {
  const ext = nombre.toLowerCase().split(".").pop();
  const id = `arch-${await huella(datos)}`;
  if (ext === "zip") {
    const entradas = await abrirZip(datos);
    const res = await Promise.all(entradas.map((e) => leerUno(e.nombre, e.datos)));
    return res.flat();
  }
  if (ext === "fit") {
    const a = await leerFit(datos, id, nombre);
    return a ? [a] : [];
  }
  if (ext === "gpx" || ext === "tcx") {
    const xml = new TextDecoder().decode(datos);
    const a = ext === "gpx" ? leerGpx(xml, id) : leerTcx(xml, id);
    return a ? [a] : [];
  }
  return [];
}

export async function importarArchivos(archivos: File[]): Promise<ResultadoImportar> {
  const actividades: Actividad[] = [];
  const errores: string[] = [];
  for (const f of archivos) {
    try {
      const res = await leerUno(f.name, await f.arrayBuffer());
      if (!res.length) errores.push(`${f.name}: no encontramos una actividad en este archivo.`);
      actividades.push(...res);
    } catch {
      errores.push(`${f.name}: no pudimos leerlo. ¿Es un .fit, .gpx, .tcx o .zip de Garmin?`);
    }
  }
  return { actividades, errores };
}
