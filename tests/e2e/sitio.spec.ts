import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const PAGINAS = [
  "/",
  "/empezar",
  "/hoy",
  "/plan",
  "/actividades",
  "/perfil",
  "/conectar",
  "/examenes",
  "/metodologia",
  "/privacidad",
];

function vigilarErrores(page: Page) {
  const errores: string[] = [];
  page.on("pageerror", (e) => errores.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errores.push(m.text());
  });
  return errores;
}

async function sinDesborde(page: Page) {
  const [ancho, vista] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    innerWidth,
  ]);
  expect(ancho).toBeLessThanOrEqual(vista);
}

test("ninguna página se corre hacia el lado ni tira errores", async ({ page }) => {
  const errores = vigilarErrores(page);
  for (const ruta of PAGINAS) {
    await page.goto(ruta);
    await page.waitForLoadState("networkidle");
    await sinDesborde(page);
  }
  expect(errores).toEqual([]);
});

test("el atleta de ejemplo muestra el entrenador trabajando", async ({ page }) => {
  const errores = vigilarErrores(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Ver un atleta de ejemplo" }).first().click();
  await expect(page).toHaveURL(/\/hoy$/);
  await expect(page.getByText("Atleta de ejemplo.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Lo que tu entrenador ajustó" })).toBeVisible();
  await expect(page.getByText("Estás más en forma: tus ritmos bajan")).toBeVisible();
  await sinDesborde(page);
  // Recorrer las secciones con el ejemplo activo
  await page.goto("/plan");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Maratón (ejemplo)");
  await page.goto("/actividades");
  await expect(page.getByRole("heading", { name: "Tus actividades" })).toBeVisible();
  await sinDesborde(page);
  // Mi perfil analiza las mismas actividades, sin depender del plan
  await page.goto("/perfil");
  await expect(page.getByRole("heading", { name: "Lo que veo en tus datos" })).toBeVisible();
  await expect(page.getByText(/^Entrenas como/)).toBeVisible();
  await sinDesborde(page);
  // Salir del ejemplo
  await page.goto("/hoy");
  await page.getByRole("button", { name: "Salir del ejemplo" }).click();
  await expect(page.getByRole("heading", { name: "Todavía no tienes un plan" })).toBeVisible();
  expect(errores).toEqual([]);
});

test("crear un plan propio y registrar cómo amanecí", async ({ page }) => {
  const errores = vigilarErrores(page);
  await page.goto("/empezar");
  await page.getByRole("button", { name: /^21K/ }).click();
  await page.getByLabel("Tu tiempo").fill("52:10");
  await page.getByLabel("¿Cuántos km corres por semana hoy?").fill("30");
  await page
    .getByRole("group", { name: "Días por semana" })
    .getByRole("button", { name: "5" })
    .click();
  await expect(page.getByText(/tu forma predice/)).toBeVisible();
  await page.getByRole("button", { name: "Crear mi plan" }).last().click();
  await expect(page).toHaveURL(/\/hoy$/);
  await expect(page.getByText("Faltan para tu 21K")).toBeVisible();
  // Registro de la mañana
  await page.getByRole("button", { name: "Registrar cómo amanecí" }).click();
  await page.getByLabel("Pulso en reposo").fill("54");
  await page.getByLabel("Horas de sueño").fill("7,5");
  await page.getByRole("button", { name: "Buena" }).click();
  await page.getByRole("button", { name: "Guardar cómo amanecí" }).click();
  await expect(page.getByRole("button", { name: "Cambiar cómo amanecí" })).toBeVisible();
  // El plan persiste al recargar
  await page.reload();
  await expect(page.getByText("Faltan para tu 21K")).toBeVisible();
  await page.goto("/plan");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Media maratón");
  await sinDesborde(page);
  expect(errores).toEqual([]);
});

test("conectar explica el estado de Strava y acepta archivos", async ({ page }) => {
  await page.goto("/conectar");
  await expect(page.getByRole("heading", { name: "Strava", exact: true })).toBeVisible();
  await expect(page.getByText(/se está habilitando|Conectar con Strava/).first()).toBeVisible();
  // Un GPX mínimo con pulso
  const puntos = Array.from({ length: 60 }, (_, i) => {
    const t = new Date(Date.UTC(2026, 11, 1, 10, 0, i * 30)).toISOString();
    return `<trkpt lat="${(-33.44 + i * 0.0008).toFixed(5)}" lon="-70.65"><ele>600</ele><time>${t}</time><extensions><gpxtpx:TrackPointExtension><gpxtpx:hr>${140 + (i % 10)}</gpxtpx:hr></gpxtpx:TrackPointExtension></extensions></trkpt>`;
  }).join("");
  const gpx = `<?xml version="1.0"?><gpx xmlns="http://www.topografix.com/GPX/1/1" xmlns:gpxtpx="http://www.garmin.com/xmlschemas/TrackPointExtension/v1"><trk><name>Trote de prueba</name><type>running</type><trkseg>${puntos}</trkseg></trk></gpx>`;
  await page.locator("#archivos").setInputFiles({
    name: "prueba.gpx",
    mimeType: "application/gpx+xml",
    buffer: Buffer.from(gpx),
  });
  await expect(page.getByText("1 actividades nuevas.")).toBeVisible();
  await page.goto("/actividades");
  await expect(page.getByText("Trote de prueba")).toBeVisible();
  // Sin plan, igual hay análisis
  await page.goto("/perfil");
  await expect(page.getByRole("heading", { name: "Así entrenas" })).toBeVisible();
});

for (const ruta of ["/", "/hoy", "/empezar", "/conectar", "/perfil"]) {
  test(`accesibilidad sin fallas graves en ${ruta}`, async ({ page }) => {
    await page.goto(ruta);
    await page.waitForLoadState("networkidle");
    const r = await new AxeBuilder({ page }).analyze();
    const graves = r.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
    expect(graves.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
}
