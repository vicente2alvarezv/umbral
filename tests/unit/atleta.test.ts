import { describe, expect, it } from "vitest";
import { comentarActividad, competenciasDe, perfilAtleta } from "@/lib/entreno/atleta";
import { esMisma, quitarDuplicados } from "@/lib/entreno/duplicados";
import { sumarDias } from "@/lib/entreno/fechas";
import type { Actividad, Deporte } from "@/lib/entreno/tipos";

const HOY = "2026-12-09";

let n = 0;
function act(
  dia: string,
  hora: string,
  deporte: Deporte,
  km: number,
  min: number,
  fc?: number,
): Actividad {
  n++;
  return {
    id: `t-${n}`,
    fuente: "strava",
    inicio: `${dia}T${hora}`,
    deporte,
    nombre: `${deporte} ${n}`,
    distanciaM: km * 1000,
    duracionS: min * 60,
    fcMedia: fc,
    fcMax: fc ? fc + 15 : undefined,
  };
}

/** Ocho semanas de triatleta: nado, bici, trote y fuerza, más un 70.3 hace 10 días. */
function triatleta(): Actividad[] {
  const out: Actividad[] = [];
  for (let d = 56; d >= 1; d--) {
    const dia = sumarDias(HOY, -d);
    const k = d % 7;
    if (k === 0) out.push(act(dia, "08:00:00", "bici", 60, 120, 130));
    if (k === 1) out.push(act(dia, "09:00:00", "carrera", 15, 80, 150));
    if (k === 2) out.push(act(dia, "07:00:00", "natacion", 2.5, 45, 125));
    if (k === 3) out.push(act(dia, "08:00:00", "carrera", 8, 46, 140));
    if (k === 4) out.push(act(dia, "10:00:00", "bici", 40, 80, 135));
    if (k === 5) out.push(act(dia, "07:00:00", "natacion", 2, 38, 120));
    if (k === 6) out.push(act(dia, "09:00:00", "fuerza", 0, 45));
    if (k === 2 || k === 5) out.push(act(dia, "18:00:00", "fuerza", 0, 40));
  }
  const dia = sumarDias(HOY, -10);
  out.push(act(dia, "10:15:00", "natacion", 1.9, 25, 150));
  out.push(act(dia, "10:44:00", "bici", 90, 155, 150));
  out.push(act(dia, "13:24:00", "carrera", 21.1, 107, 160));
  return out;
}

describe("duplicados", () => {
  it("junta el rodillo grabado por la app virtual y por el reloj", () => {
    const virtual = act("2026-11-19", "08:50:54", "bici", 37.5, 91, 130);
    const reloj = act("2026-11-19", "08:50:52", "bici", 0, 91, 131);
    expect(esMisma(virtual, reloj)).toBe(true);
    const limpia = quitarDuplicados([reloj, virtual]);
    expect(limpia).toHaveLength(1);
    expect(limpia[0]!.distanciaM).toBe(37500); // queda la copia con distancia
  });

  it("junta una copia idéntica subida 9 minutos después", () => {
    const a = act("2026-11-03", "18:27:57", "bici", 10.6518, 22.65);
    const b = act("2026-11-03", "18:36:43", "bici", 10.6518, 22.65);
    expect(esMisma(a, b)).toBe(true);
  });

  it("no junta deportes distintos a la misma hora ni sesiones distintas", () => {
    expect(
      esMisma(
        act("2026-11-29", "13:30:54", "otro", 0.66, 6),
        act("2026-11-29", "13:37:27", "carrera", 20.9, 107),
      ),
    ).toBe(false);
    expect(
      esMisma(
        act("2026-12-08", "07:14:11", "fuerza", 0, 34),
        act("2026-12-08", "08:16:50", "bici", 29, 65),
      ),
    ).toBe(false);
  });
});

describe("perfil del atleta", () => {
  it("encuentra el medio Ironman encadenado", () => {
    const c = competenciasDe(triatleta());
    expect(c).toHaveLength(1);
    expect(c[0]!.nombre).toBe("Medio Ironman (70.3)");
    expect(c[0]!.totalS).toBeGreaterThan(4.5 * 3600);
  });

  it("reconoce a una triatleta y arma hallazgos con sus cifras", () => {
    const p = perfilAtleta(triatleta(), { sexo: "f" }, [], HOY)!;
    expect(p.tipo).toBe("triatleta");
    expect(p.mes.horas).toBeGreaterThan(5);
    expect(p.hallazgos[0]!.titulo).toBe("Entrenas como triatleta");
    expect(p.hallazgos.some((h) => h.titulo.startsWith("Medio Ironman"))).toBe(true);
    expect(p.semanas).toHaveLength(12);
    // El trote del 70.3 no cuenta para el nivel corriendo (venía de nadar y pedalear).
    expect(p.vdot?.fuente).not.toContain("21,1 km");
  });

  it("comenta cada actividad en una o dos frases", () => {
    const lista = triatleta();
    const p = perfilAtleta(lista, { sexo: "f" }, [], HOY)!;
    const trote = lista.find((a) => a.deporte === "carrera" && a.distanciaM === 21100)!;
    expect(comentarActividad(trote, lista, p, "f").etiqueta).toBe("Competencia");
    const fuerza = lista.find((a) => a.deporte === "fuerza")!;
    expect(comentarActividad(fuerza, lista, p, "f").texto).toContain("fuerza");
    const suave = lista.filter((a) => a.deporte === "carrera").at(-2)!;
    expect(comentarActividad(suave, lista, p, "f").texto.length).toBeGreaterThan(10);
  });

  it("sin actividades no inventa nada", () => {
    expect(perfilAtleta([], {}, [], HOY)).toBeNull();
  });
});
