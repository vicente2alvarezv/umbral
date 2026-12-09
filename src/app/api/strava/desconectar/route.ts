import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, configStrava, descifrar, sesionVigente } from "@/lib/strava";

// Desconecta: le pide a Strava que revoque el permiso y borra la cookie.
export async function POST(req: NextRequest) {
  const cfg = configStrava();
  const sesion = cfg ? await descifrar(req.cookies.get(COOKIE)?.value, cfg.secreto) : null;
  if (cfg && sesion) {
    try {
      const { sesion: vigente } = await sesionVigente(cfg, sesion);
      await fetch("https://www.strava.com/oauth/deauthorize", {
        method: "POST",
        headers: { Authorization: `Bearer ${vigente.acceso}` },
      });
    } catch {
      // Si Strava no responde igual se borra la cookie: sin ella, Umbral ya no puede leer nada.
    }
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE);
  return res;
}
