import { NextResponse, type NextRequest } from "next/server";
import { ALCANCE, COOKIE_ESTADO, configStrava, OPCIONES_COOKIE } from "@/lib/strava";

export async function GET(req: NextRequest) {
  const cfg = configStrava();
  const origen = req.nextUrl.origin;
  if (!cfg) return NextResponse.redirect(`${origen}/conectar?strava=sin-configurar`);
  const estado = crypto.randomUUID();
  const url = new URL("https://www.strava.com/oauth/authorize");
  url.searchParams.set("client_id", cfg.id);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", `${origen}/api/strava/callback`);
  url.searchParams.set("approval_prompt", "auto");
  url.searchParams.set("scope", ALCANCE);
  url.searchParams.set("state", estado);
  const res = NextResponse.redirect(url);
  res.cookies.set(COOKIE_ESTADO, estado, { ...OPCIONES_COOKIE, maxAge: 600 });
  return res;
}
