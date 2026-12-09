import "server-only";
import { z } from "zod";
import type { Actividad } from "@/lib/entreno/tipos";
import { deporteDeTexto } from "@/lib/importar/puntos";

// Conexión con Strava (OAuth 2). Las llaves de acceso viven en una cookie cifrada (AES-GCM)
// que solo lee el servidor: Umbral no guarda tus datos en ninguna base.
// Requiere STRAVA_CLIENT_ID y STRAVA_CLIENT_SECRET (app creada en strava.com/settings/api).

export const COOKIE = "umbral_strava";
export const COOKIE_ESTADO = "umbral_strava_estado";
export const ALCANCE = "read,activity:read_all,profile:read_all";

export function configStrava(): { id: string; secreto: string } | null {
  const id = process.env.STRAVA_CLIENT_ID;
  const secreto = process.env.STRAVA_CLIENT_SECRET;
  return id && secreto ? { id, secreto } : null;
}

const sesionSchema = z.object({
  acceso: z.string(),
  refresco: z.string(),
  vence: z.number(),
  atleta: z.number(),
  nombre: z.string().optional(),
});
export type SesionStrava = z.infer<typeof sesionSchema>;

async function llave(secreto: string): Promise<CryptoKey> {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`umbral-cookie-v1:${secreto}`),
  );
  return crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);
}

const b64 = (u: Uint8Array) => Buffer.from(u).toString("base64url");
const deB64 = (s: string) => new Uint8Array(Buffer.from(s, "base64url"));

export async function cifrar(sesion: SesionStrava, secreto: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const datos = new TextEncoder().encode(JSON.stringify(sesion));
  const cif = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await llave(secreto), datos),
  );
  return `${b64(iv)}.${b64(cif)}`;
}

export async function descifrar(
  valor: string | undefined,
  secreto: string,
): Promise<SesionStrava | null> {
  if (!valor) return null;
  try {
    const [iv, cif] = valor.split(".");
    const datos = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: deB64(iv!) },
      await llave(secreto),
      deB64(cif!),
    );
    return sesionSchema.parse(JSON.parse(new TextDecoder().decode(datos)));
  } catch {
    return null;
  }
}

const tokenSchema = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  expires_at: z.number(),
  athlete: z.object({ id: z.number(), firstname: z.string().nullish() }).optional(),
});

export async function pedirToken(
  cfg: { id: string; secreto: string },
  cuerpo: Record<string, string>,
): Promise<z.infer<typeof tokenSchema>> {
  const r = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: cfg.id, client_secret: cfg.secreto, ...cuerpo }),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`Strava respondió ${r.status}`);
  return tokenSchema.parse(await r.json());
}

/** Devuelve una sesión con el acceso vigente (lo renueva si vence en menos de 5 minutos). */
export async function sesionVigente(
  cfg: { id: string; secreto: string },
  s: SesionStrava,
): Promise<{ sesion: SesionStrava; renovada: boolean }> {
  if (s.vence - 300 > Date.now() / 1000) return { sesion: s, renovada: false };
  const t = await pedirToken(cfg, { grant_type: "refresh_token", refresh_token: s.refresco });
  return {
    sesion: { ...s, acceso: t.access_token, refresco: t.refresh_token, vence: t.expires_at },
    renovada: true,
  };
}

const actividadStravaSchema = z.object({
  id: z.number(),
  name: z.string(),
  sport_type: z.string().optional(),
  type: z.string().optional(),
  start_date_local: z.string(),
  distance: z.number(),
  moving_time: z.number(),
  total_elevation_gain: z.number().nullish(),
  average_heartrate: z.number().nullish(),
  max_heartrate: z.number().nullish(),
});

export function deStrava(a: z.infer<typeof actividadStravaSchema>): Actividad | null {
  if (a.moving_time <= 0) return null;
  return {
    id: `strava-${a.id}`,
    fuente: "strava",
    // Strava marca la hora local con una "Z" aunque no sea UTC: se quita.
    inicio: a.start_date_local.replace(/Z$/, "").slice(0, 19),
    deporte: deporteDeTexto(a.sport_type ?? a.type),
    nombre: a.name,
    distanciaM: Math.round(a.distance),
    duracionS: a.moving_time,
    desnivelM: a.total_elevation_gain ?? undefined,
    fcMedia: a.average_heartrate ? Math.round(a.average_heartrate) : undefined,
    fcMax: a.max_heartrate ? Math.round(a.max_heartrate) : undefined,
  };
}

/** Actividades desde una fecha (segundos Unix), hasta 3 páginas de 100. */
export async function actividadesDesde(acceso: string, despues: number): Promise<Actividad[]> {
  const out: Actividad[] = [];
  for (let pagina = 1; pagina <= 3; pagina++) {
    const url = `https://www.strava.com/api/v3/athlete/activities?after=${despues}&per_page=100&page=${pagina}`;
    const r = await fetch(url, {
      headers: { Authorization: `Bearer ${acceso}` },
      cache: "no-store",
    });
    if (!r.ok) throw new Error(`Strava respondió ${r.status}`);
    const lista = z.array(z.unknown()).parse(await r.json());
    for (const x of lista) {
      const p = actividadStravaSchema.safeParse(x);
      const act = p.success ? deStrava(p.data) : null;
      if (act) out.push(act);
    }
    if (lista.length < 100) break;
  }
  return out;
}

const atletaSchema = z.object({
  firstname: z.string().nullish(),
  sex: z.string().nullish(),
});

/** Nombre y sexo del perfil de Strava (el sexo afina la fórmula de carga). */
export async function datosAtleta(
  acceso: string,
): Promise<{ nombre?: string; sexo?: "f" | "m" } | null> {
  try {
    const r = await fetch("https://www.strava.com/api/v3/athlete", {
      headers: { Authorization: `Bearer ${acceso}` },
      cache: "no-store",
    });
    if (!r.ok) return null;
    const p = atletaSchema.safeParse(await r.json());
    if (!p.success) return null;
    const sexo = p.data.sex === "F" ? "f" : p.data.sex === "M" ? "m" : undefined;
    return { nombre: p.data.firstname ?? undefined, sexo };
  } catch {
    return null;
  }
}

export const OPCIONES_COOKIE = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 180,
};
