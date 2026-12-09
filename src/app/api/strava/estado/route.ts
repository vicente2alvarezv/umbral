import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, configStrava, descifrar } from "@/lib/strava";

export async function GET(req: NextRequest) {
  const cfg = configStrava();
  const sesion = cfg ? await descifrar(req.cookies.get(COOKIE)?.value, cfg.secreto) : null;
  return NextResponse.json(
    { configurado: Boolean(cfg), conectado: Boolean(sesion), nombre: sesion?.nombre ?? null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
