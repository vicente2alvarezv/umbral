// Formatos en español de Chile: coma decimal y ritmos en minutos por kilómetro.

export function formatoRitmo(segundosPorKm: number, conUnidad = true): string {
  const s = Math.round(segundosPorKm);
  const txt = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  return conUnidad ? `${txt}/km` : txt;
}

export function formatoDuracion(segundos: number): string {
  const s = Math.round(segundos);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(ss).padStart(2, "0")}`
    : `${m}:${String(ss).padStart(2, "0")}`;
}

/** "1 h 05 min" o "48 min" */
export function formatoMinutos(segundos: number): string {
  const min = Math.round(segundos / 60);
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min`;
}

export function formatoKm(km: number, decimales = 1): string {
  return `${km.toLocaleString("es-CL", { maximumFractionDigits: decimales, minimumFractionDigits: 0 })} km`;
}

export function formatoNumero(x: number, decimales = 0): string {
  return x.toLocaleString("es-CL", {
    maximumFractionDigits: decimales,
    minimumFractionDigits: decimales,
  });
}

/** "4:30" o "1:32:10" → segundos. Devuelve null si no se entiende. */
export function leerTiempo(txt: string): number | null {
  const partes = txt
    .trim()
    .split(":")
    .map((p) => p.trim());
  if (partes.length < 2 || partes.length > 3 || partes.some((p) => !/^\d{1,3}$/.test(p)))
    return null;
  const n = partes.map(Number);
  const s = n.length === 3 ? n[0]! * 3600 + n[1]! * 60 + n[2]! : n[0]! * 60 + n[1]!;
  if (n.slice(1).some((x) => x >= 60)) return null;
  return s > 0 ? s : null;
}
