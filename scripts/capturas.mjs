// Capturas del sitio (por defecto el publicado) en celular y computador.
// Uso: node scripts/capturas.mjs [url-base] [carpeta]
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const base = process.argv[2] ?? "https://umbral-entrena.vercel.app";
const carpeta = process.argv[3] ?? "capturas";
mkdirSync(carpeta, { recursive: true });

const tamanos = { celular: { width: 390, height: 844 }, computador: { width: 1440, height: 900 } };
const navegador = await chromium.launch({ channel: "chrome" });
for (const [nombre, viewport] of Object.entries(tamanos)) {
  const ctx = await navegador.newContext({
    viewport,
    locale: "es-CL",
    timezoneId: "America/Santiago",
    deviceScaleFactor: 2,
  });
  const page = await ctx.newPage();
  await page.goto(base + "/");
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `${carpeta}/${nombre}-1-portada.png` });
  await page.locator("[role=tablist] button").nth(2).click();
  await page.waitForTimeout(2500);
  await page.locator("[role=tablist]").scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -260));
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${carpeta}/${nombre}-2-mal-dia.png` });
  await page.getByRole("button", { name: "Ver un atleta de ejemplo" }).first().click();
  await page.waitForURL("**/hoy");
  await page.waitForTimeout(800);
  await page.screenshot({
    path: `${carpeta}/${nombre}-3-hoy.png`,
    fullPage: nombre === "computador",
  });
  await page.goto(base + "/plan");
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${carpeta}/${nombre}-4-plan.png` });
  await page.goto(base + "/empezar");
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${carpeta}/${nombre}-5-empezar.png` });
  await ctx.close();
}
await navegador.close();
console.log("listo:", carpeta);
