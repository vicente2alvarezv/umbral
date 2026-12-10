import { describe, expect, it } from "vitest";
import { crearCuento } from "@/components/portada/cuento";
import { crearReorganiza } from "@/components/portada/casos";

// La portada cuenta un ejemplo armado sobre el plan real: si el generador cambia, estas pruebas
// avisan antes de que la portada muestre algo que no calza.
describe("portada: tu semana se reorganiza", () => {
  for (const hoy of ["2026-12-09", "2027-03-01", "2027-06-20"]) {
    const r = crearReorganiza(crearCuento(hoy));

    it(`arma 4 semanas del plan real (${hoy})`, () => {
      expect(r.plan).toHaveLength(28);
      expect(r.plan[1]!.tipo).toBe("umbral");
      expect(r.semanas).toHaveLength(4);
    });

    it(`cada cambio cae en un día con sesión y lo tachado es de esta semana (${hoy})`, () => {
      for (const caso of r.casos) {
        for (const [i, c] of Object.entries(caso.cambios)) {
          expect(r.plan[Number(i)]!.tipo, `${caso.nombre}, día ${i}`).not.toBe("descanso");
          if ("x" in c) expect(Number(i)).toBeLessThan(7);
        }
        for (const g of caso.golpe) expect(caso.cambios[g]).toBeDefined();
      }
    });

    it(`se pierde poco y nunca se suman kilómetros de golpe (${hoy})`, () => {
      const total = (k: number[], nuevo: boolean, c: (typeof r.casos)[number]) =>
        k.reduce((t, s) => t + r.kmDe(c.cambios, s, nuevo), 0);
      const [tarde, mal, enfermo] = r.casos;
      expect(total([0, 1, 2, 3], false, tarde!) - total([0, 1, 2, 3], true, tarde!)).toBe(10.5);
      expect(total([0, 1, 2, 3], false, mal!) - total([0, 1, 2, 3], true, mal!)).toBe(3.5);
      // Tras enfermarse, la vuelta sube de a poco: cada semana a lo más ~20 % sobre la anterior.
      expect(r.kmDe(enfermo!.cambios, 1, true)).toBeLessThan(r.kmDe(enfermo!.cambios, 1, false));
      expect(r.kmDe(enfermo!.cambios, 2, true)).toBeLessThanOrEqual(
        r.kmDe(enfermo!.cambios, 1, true) * 1.2,
      );
      expect(tarde!.resumen).toContain("10,5 km de 189,5");
    });
  }
});
