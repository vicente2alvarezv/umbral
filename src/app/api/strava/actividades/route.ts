import { NextResponse, type NextRequest } from "next/server";
import {
  actividadesDesde,
  cifrar,
  COOKIE,
  configStrava,
  datosAtleta,
  descifrar,
  OPCIONES_COOKIE,
  sesionVigente,
} from "@/lib/strava";

// Trae tus actividades de Strava. No se guardan en el servidor: van directo a tu navegador.
export async function GET(req: NextRequest) {
  const cfg = configStrava();
  if (!cfg) return NextResponse.json({ error: "sin-configurar" }, { status: 503 });
  const sesion = await descifrar(req.cookies.get(COOKIE)?.value, cfg.secreto);
  if (!sesion) return NextResponse.json({ error: "sin-conexion" }, { status: 401 });
  const dias = Math.min(365, Math.max(7, Number(req.nextUrl.searchParams.get("dias")) || 120));
  try {
    const { sesion: vigente, renovada } = await sesionVigente(cfg, sesion);
    const despues = Math.floor(Date.now() / 1000) - dias * 86400;
    const [actividades, atleta] = await Promise.all([
      actividadesDesde(vigente.acceso, despues),
      datosAtleta(vigente.acceso),
    ]);
    const res = NextResponse.json(
      {
        actividades,
        nombre: vigente.nombre ?? null,
        atleta,
        traidoEn: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
    if (renovada) res.cookies.set(COOKIE, await cifrar(vigente, cfg.secreto), OPCIONES_COOKIE);
    return res;
  } catch {
    return NextResponse.json({ error: "strava-no-responde" }, { status: 502 });
  }
}
