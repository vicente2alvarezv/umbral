import { describe, expect, it } from "vitest";
import { analizar, estimarVdot } from "@/lib/entreno/ajustes";
import { serieDeCarga, razonCarga, cargaDe } from "@/lib/entreno/carga";
import { atletaDeEjemplo } from "@/lib/entreno/demo";
import { disposicionDe } from "@/lib/entreno/disposicion";
import { diaSemana, diasEntre, lunesDe, sumarDias } from "@/lib/entreno/fechas";
import { formatoDuracion, formatoRitmo, leerTiempo } from "@/lib/entreno/formato";
import { generarPlan, volumenes } from "@/lib/entreno/plan";
import type { Objetivo } from "@/lib/entreno/tipos";
import { predecirTiempo, ritmosDeVdot, vdotDeCarrera, vdotPorPulso } from "@/lib/entreno/vdot";
import { pulsoBase, zonasDePulso } from "@/lib/entreno/zonas";

const HOY = "2026-12-09"; // miércoles

describe("fórmulas VDOT (Daniels y Gilbert)", () => {
  it("coinciden con la tabla publicada para VDOT 50 (±1 %)", () => {
    // Daniels' Running Formula: VDOT 50 → 5K 19:57, 10K 41:21, media 1:31:35, maratón 3:10:49.
    const casos: [number, number][] = [
      [5000, 19 * 60 + 57],
      [10000, 41 * 60 + 21],
      [21097.5, 3600 + 31 * 60 + 35],
      [42195, 3 * 3600 + 10 * 60 + 49],
    ];
    for (const [d, t] of casos) {
      expect(Math.abs(predecirTiempo(50, d) - t) / t).toBeLessThan(0.01);
      expect(vdotDeCarrera(d, t)).toBeCloseTo(50, 0);
    }
  });

  it("los ritmos quedan en el orden correcto", () => {
    const r = ritmosDeVdot(50);
    expect(r.rapido).toBeLessThan(r.series);
    expect(r.series).toBeLessThan(r.umbral);
    expect(r.umbral).toBeLessThan(r.media);
    expect(r.media).toBeLessThan(r.maraton);
    expect(r.maraton).toBeLessThan(r.suave.min);
    expect(r.suave.min).toBeLessThan(r.suave.max);
    // Tabla de Daniels, VDOT 50: umbral 4:15/km, series 3:55/km, maratón 4:31/km.
    expect(Math.abs(r.umbral - 255)).toBeLessThanOrEqual(3);
    expect(Math.abs(r.series - 235)).toBeLessThanOrEqual(3);
    expect(Math.abs(r.maraton - 271)).toBeLessThanOrEqual(3);
  });

  it("estima la forma por el pulso solo en rangos razonables", () => {
    expect(vdotPorPulso(3, 100, 50, 185)).toBeNull(); // pulso demasiado bajo para juzgar
    const v = vdotPorPulso(1000 / 330, 145, 50, 185);
    expect(v).toBeGreaterThan(35);
    expect(v).toBeLessThan(60);
  });
});

describe("fechas y formatos", () => {
  it("la semana parte el lunes", () => {
    expect(diaSemana("2026-12-07")).toBe(0);
    expect(diaSemana("2026-12-13")).toBe(6);
    expect(lunesDe(HOY)).toBe("2026-12-07");
    expect(sumarDias("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("formatea ritmos y tiempos", () => {
    expect(formatoRitmo(305)).toBe("5:05/km");
    expect(formatoDuracion(3 * 3600 + 65)).toBe("3:01:05");
    expect(leerTiempo("48:30")).toBe(2910);
    expect(leerTiempo("1:32:10")).toBe(5530);
    expect(leerTiempo("48:70")).toBeNull();
    expect(leerTiempo("abc")).toBeNull();
  });
});

const objetivo: Objetivo = {
  distancia: "42k",
  fecha: "2027-04-25",
  marca: { distanciaM: 10000, tiempoS: 48 * 60 + 30 },
  kmSemana: 35,
  diasPorSemana: 5,
  diaLargo: 6,
};

describe("generador del plan", () => {
  const plan = generarPlan(objetivo, HOY);

  it("termina el día de la carrera y parte esta semana", () => {
    const ultima = plan.semanas.at(-1)!;
    expect(ultima.fase).toBe("carrera");
    expect(ultima.sesiones.at(-1)!.fecha).toBe(objetivo.fecha);
    expect(ultima.sesiones.at(-1)!.tipo).toBe("carrera");
    expect(plan.semanas[0]!.inicio).toBe("2026-12-07");
  });

  it("nunca sube más de 8 % por semana (salvo al volver de una descarga)", () => {
    const vols = volumenes(objetivo, plan.semanas.length);
    for (let i = 1; i < vols.length; i++) {
      if (vols[i - 1]!.descarga) continue;
      expect(vols[i]!.km).toBeLessThanOrEqual(vols[i - 1]!.km * 1.08 + 0.5);
    }
  });

  it("tiene semanas de descarga y un afinamiento al final", () => {
    expect(plan.semanas.some((s) => s.descarga)).toBe(true);
    const fases = plan.semanas.map((s) => s.fase);
    expect(fases.slice(-3)).toEqual(["afinamiento", "afinamiento", "carrera"]);
    const pico = Math.max(...plan.semanas.map((s) => s.km));
    expect(plan.semanas.at(-2)!.km).toBeLessThan(pico * 0.75);
  });

  it("respeta los días por semana y el día del fondo", () => {
    for (const s of plan.semanas.slice(0, -1)) {
      expect(s.sesiones).toHaveLength(5);
      const largo = s.sesiones.find((x) => x.tipo === "largo")!;
      expect(diaSemana(largo.fecha)).toBe(6);
      expect(largo.km).toBeLessThanOrEqual(32);
    }
  });

  it("sirve para 3 a 6 días y todas las distancias", () => {
    for (const dias of [3, 4, 5, 6]) {
      for (const distancia of ["5k", "10k", "21k", "42k"] as const) {
        const p = generarPlan({ ...objetivo, diasPorSemana: dias, distancia, diaLargo: 5 }, HOY);
        expect(p.semanas.at(-1)!.sesiones.at(-1)!.tipo).toBe("carrera");
        for (const s of p.semanas)
          for (const x of s.sesiones) expect(x.km).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("con una carrera muy cercana igual arma la semana de carrera", () => {
    const p = generarPlan({ ...objetivo, fecha: "2026-12-13" }, HOY);
    expect(p.semanas).toHaveLength(1);
    expect(p.semanas[0]!.sesiones.at(-1)!.tipo).toBe("carrera");
  });
});

describe("carga, fatiga y cómo amaneciste", () => {
  it("la fatiga sube más rápido que el estado físico", () => {
    const cargas = Array.from({ length: 60 }, (_, i) => ({
      dia: sumarDias("2026-10-01", i),
      carga: i >= 50 ? 150 : 50,
    }));
    const serie = serieDeCarga(cargas, "2026-11-29");
    const ultimo = serie.at(-1)!;
    expect(ultimo.fatiga).toBeGreaterThan(ultimo.forma);
    expect(razonCarga(ultimo)!).toBeGreaterThan(1.3);
  });

  it("una hora en el umbral vale 100 puntos", () => {
    const base = { fcMax: 190, fcReposo: 50, fcUmbral: 169, estimado: [] };
    const c = cargaDe(
      {
        id: "x",
        fuente: "ejemplo",
        inicio: "2026-12-01T07:00:00",
        deporte: "carrera",
        nombre: "",
        distanciaM: 13000,
        duracionS: 3600,
        fcMedia: 169,
      },
      base,
      1000 / 277,
    );
    expect(c.puntos).toBeCloseTo(100, 0);
  });

  it("dormir poco con pulso alto baja la intensidad; un dolor fuerte manda a descansar", () => {
    const previos = Array.from({ length: 10 }, (_, i) => ({
      fecha: sumarDias(HOY, -i - 1),
      fcReposo: 50,
      vfc: 60,
      sueno: 7.5,
    }));
    const mal = disposicionDe([...previos, { fecha: HOY, fcReposo: 55, sueno: 6 }], HOY);
    expect(mal.nivel).toBe("suave");
    const dolor = disposicionDe([...previos, { fecha: HOY, dolor: 3 }], HOY);
    expect(dolor.nivel).toBe("descanso");
    const bien = disposicionDe([...previos, { fecha: HOY, fcReposo: 50, vfc: 62, sueno: 8 }], HOY);
    expect(bien.nivel).toBe("listo");
  });

  it("las zonas cubren de reposo a máximo sin huecos", () => {
    const base = pulsoBase({ fcMax: 190, fcReposo: 50 }, [], []);
    const z = zonasDePulso(base);
    expect(z).toHaveLength(5);
    for (let i = 1; i < z.length; i++) expect(z[i]!.desde).toBe(z[i - 1]!.hasta);
    expect(z.at(-1)!.hasta).toBe(190);
  });
});

describe("el entrenador con el atleta de ejemplo", () => {
  const datos = atletaDeEjemplo(HOY);
  const a = analizar({ ...datos, hoy: HOY });

  it("detecta que la forma real es mejor y baja los ritmos", () => {
    const base = pulsoBase(datos.perfil, datos.actividades, datos.chequeos);
    const est = estimarVdot(datos.actividades, base, HOY)!;
    expect(est).toBeGreaterThan(datos.plan.vdot + 1.5);
    expect(a.ajustes.some((x) => x.tipo === "ritmos")).toBe(true);
    expect(a.plan.ritmos.umbral).toBeLessThan(datos.plan.ritmos.umbral);
  });

  it("hoy durmió poco: la sesión de hoy se aliviana", () => {
    expect(a.disposicion.nivel).not.toBe("listo");
    expect(a.ajustes.some((x) => x.id === "hoy")).toBe(true);
    const deHoy = a.sesiones.filter((s) => s.fecha === HOY);
    for (const s of deHoy) expect(s.clave && s.tipo !== "largo").toBe(false);
  });

  it("avisa la sesión clave que se saltó, sin acumularla", () => {
    expect(a.ajustes.some((x) => x.id === "saltadas")).toBe(true);
  });

  it("las semanas pasadas no cambian al rehacer los ritmos", () => {
    const lunes = lunesDe(HOY);
    const pasadas = a.plan.semanas.filter((s) => diasEntre(s.inicio, lunes) > 0);
    for (const s of pasadas) {
      const orig = datos.plan.semanas.find((x) => x.inicio === s.inicio)!;
      expect(s.sesiones.map((x) => x.km)).toEqual(orig.sesiones.map((x) => x.km));
    }
  });

  it("predice un tiempo de maratón razonable", () => {
    expect(a.prediccion).toBeGreaterThan(3 * 3600);
    expect(a.prediccion).toBeLessThan(4.5 * 3600);
  });
});
