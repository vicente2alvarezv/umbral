// Genera los PNG del ícono "Pista en U" a partir del SVG grande (con la línea de partida):
// apple-icon (180), íconos para instalar (192 y 512) y el de la app de Strava (1024, cuadrado sin bordes).
// Uso: node scripts/iconos.mjs [carpeta-extra-para-strava]
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const detalle = (redondeo) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<rect width="64" height="64" rx="${redondeo}" fill="#0f1219"/>
<path d="M17 14v20a15 15 0 0 0 30 0V14" fill="none" stroke="#d4ff3a" stroke-width="4.5" stroke-linecap="round"/>
<path d="M26 14v20a6 6 0 0 0 12 0V14" fill="none" stroke="#f4f5f1" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>
<path d="M14 20h10M40 20h10" stroke="#f4f5f1" stroke-width="2" stroke-linecap="round"/></svg>`;

const salidas = [
  // iOS redondea solo las esquinas: se entrega cuadrado.
  { ruta: "src/app/apple-icon.png", tam: 180, svg: detalle(0) },
  { ruta: "public/icono-192.png", tam: 192, svg: detalle(18) },
  { ruta: "public/icono-512.png", tam: 512, svg: detalle(18) },
];
const extra = process.argv[2];
if (extra) {
  mkdirSync(extra, { recursive: true });
  salidas.push({ ruta: `${extra}/umbral-icono-strava.png`, tam: 1024, svg: detalle(0) });
}
mkdirSync("public", { recursive: true });

const navegador = await chromium.launch({ channel: "chrome" });
const page = await navegador.newPage();
for (const s of salidas) {
  await page.setViewportSize({ width: s.tam, height: s.tam });
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}svg{display:block;width:${s.tam}px;height:${s.tam}px}</style>${s.svg}`,
  );
  await page.locator("svg").screenshot({ path: s.ruta, omitBackground: true });
  console.log("ok", s.ruta);
}
await navegador.close();
