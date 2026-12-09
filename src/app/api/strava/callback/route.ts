import { NextResponse, type NextRequest } from "next/server";
import {
  cifrar,
  COOKIE,
  COOKIE_ESTADO,
  configStrava,
  OPCIONES_COOKIE,
  pedirToken,
} from "@/lib/strava";

export async function GET(req: NextRequest) {
  const origen = req.nextUrl.origin;
  const volver = (estado: string) => {
    const res = NextResponse.redirect(`${origen}/conectar?strava=${estado}`);
    res.cookies.delete(COOKIE_ESTADO);
    return res;
  };
  const cfg = configStrava();
  if (!cfg) return volver("sin-configurar");
  const p = req.nextUrl.searchParams;
  if (p.get("error")) return volver("cancelado");
  const codigo = p.get("code");
  if (!codigo || p.get("state") !== req.cookies.get(COOKIE_ESTADO)?.value) return volver("error");
  // Sin permiso para leer actividades no hay nada que analizar.
  if (!(p.get("scope") ?? "").includes("activity:read")) return volver("sin-permiso");
  try {
    const t = await pedirToken(cfg, { code: codigo, grant_type: "authorization_code" });
    const valor = await cifrar(
      {
        acceso: t.access_token,
        refresco: t.refresh_token,
        vence: t.expires_at,
        atleta: t.athlete?.id ?? 0,
        nombre: t.athlete?.firstname ?? undefined,
      },
      cfg.secreto,
    );
    const res = volver("ok");
    res.cookies.set(COOKIE, valor, OPCIONES_COOKIE);
    return res;
  } catch {
    return volver("error");
  }
}
