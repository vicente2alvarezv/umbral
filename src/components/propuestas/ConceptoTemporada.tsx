"use client";

import { useState } from "react";
import { formatoDuracion, formatoKm, formatoNumero } from "@/lib/entreno/formato";
import type { TipoSesion } from "@/lib/entreno/tipos";
import type { Cuento } from "./cuento";
import {
  COLORES,
  Escena,
  Lienzo,
  capsula,
  rgba,
  texto,
  tramo,
  useCapitulos,
  type Pincel,
} from "./escena";

// E · La temporada de perfil: cada columna es una semana y cada punto, medio kilómetro.
// Se lee como una cordillera: sube de a poco, descansa cada 4 semanas y baja antes de la carrera.

type Grano = {
  s: number;
  j: number;
  tipo: TipoSesion;
  tipoAhora: TipoSesion;
  quitado: boolean;
  fuerte: boolean;
  x: number;
  y: number;
  fase: number;
};

const POR_KM = 2;
const ANCHO = 2;

const FASE: Record<string, string> = {
  base: "Base",
  construccion: "Construcción",
  especifico: "Específico",
  afinamiento: "Final",
  carrera: "Final",
};

export function ConceptoTemporada({ c }: { c: Cuento }) {
  const estado = useCapitulos(4, 7500);
  const hoy = c.hoyDia;
  const pasada = c.semanas[c.iSemanaHoy - 1];

  const [dibujar] = useState(() => {
    const granos = (() => {
      let s = 9;
      const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
      const lista: Grano[] = [];
      c.semanas.forEach((sem, si) => {
        // Las sesiones de cada semana, apiladas por día (así se ven las rayas de lo fuerte).
        const lista2 = sem.sesiones.map((x) => ({
          tipo: x.tipo,
          km: x.km,
          d: si === c.iSemanaHoy ? c.semana[x.dia] : undefined,
        }));
        let j = 0;
        for (const ses of lista2) {
          const n = Math.round(ses.km * POR_KM);
          const quedan = ses.d ? Math.round(ses.d.kmAhora * POR_KM) : n;
          for (let q = 0; q < n; q++)
            lista.push({
              s: si,
              j: j++,
              tipo: ses.tipo,
              tipoAhora: ses.d && ses.d.i === hoy.i ? ses.d.tipoAhora : ses.tipo,
              quitado: Boolean(ses.d && ses.d.i === hoy.i && q >= quedan),
              fuerte: ses.tipo === "umbral" || ses.tipo === "series" || ses.tipo === "ritmo",
              x: azar() * 400,
              y: -30 - azar() * 300,
              fase: azar() * 6.28,
            });
        }
      });
      return lista;
    })();

    return (p: Pincel) => {
      const { ctx, w, h, cap, tc, t } = p;
      const angosto = w < 520;
      const pad = angosto ? 4 : 10;
      const izq = angosto ? 30 : 44;
      const n = c.semanas.length;
      const colW = (w - pad - izq) / n;
      const base = h - (angosto ? 44 : 50);
      const techo = angosto ? 84 : 92;
      const maxKm = Math.max(...c.semanas.map((s) => s.km));
      const filas = (maxKm * POR_KM) / ANCHO;
      const cell = Math.min((base - techo) / (filas + 2), colW / (ANCHO + 0.9));
      const cx = (i: number) => izq + colW * (i + 0.5);
      const yKm = (km: number) => base - ((km * POR_KM) / ANCHO) * cell;
      const k = p.k(420);

      // Guías de km, con su cifra en el margen izquierdo
      for (const km of [0, 25, 50]) {
        const y = km === 0 ? base : yKm(km);
        if (km > 0) {
          ctx.strokeStyle = "rgba(255,255,255,0.07)";
          ctx.beginPath();
          ctx.moveTo(izq, y);
          ctx.lineTo(w - pad, y);
          ctx.stroke();
        }
        texto(p, km === 50 && !angosto ? "50 km" : String(km), izq - 6, y + 4, {
          tam: angosto ? 10 : 11,
          alin: "right",
          color: "rgba(139,147,163,0.95)",
        });
      }
      texto(p, "km por semana", pad, yKm(50) - 14, {
        tam: angosto ? 10 : 11,
        alin: "left",
        color: "rgba(139,147,163,0.95)",
      });
      // Piso y fases
      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.beginPath();
      ctx.moveTo(izq, base + 2);
      ctx.lineTo(w - pad, base + 2);
      ctx.stroke();
      let i0 = 0;
      for (let i = 1; i <= n; i++) {
        const fin = i === n || FASE[c.semanas[i]!.fase] !== FASE[c.semanas[i0]!.fase];
        if (!fin) continue;
        const xa = izq + colW * i0 + 2;
        const xb = izq + colW * i - 2;
        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        ctx.beginPath();
        ctx.moveTo(xa, base + 10);
        ctx.lineTo(xa, base + 14);
        ctx.lineTo(xb, base + 14);
        ctx.lineTo(xb, base + 10);
        ctx.stroke();
        texto(p, FASE[c.semanas[i0]!.fase]!, (xa + xb) / 2, base + 30, {
          tam: angosto ? 10.5 : 12,
          alin: "center",
          color: "rgba(166,173,187,1)",
        });
        i0 = i;
      }

      // Granos
      const hechos = c.semanas.map((s) => Math.round(s.hecho * POR_KM));
      const enSemana = new Map<number, number>();
      let iq = 0;
      // Desde "Hoy", la columna de esta semana se compacta: no queda un hueco donde salió lo de hoy.
      let jHoy = 0;
      for (const g of granos) {
        let jj = g.j;
        if (g.s === c.iSemanaHoy && !g.quitado) jj = cap >= 2 ? jHoy++ : g.j;
        const fila = Math.floor(jj / ANCHO);
        const colm = (jj % ANCHO) - (ANCHO - 1) / 2;
        let tx = cx(g.s) + colm * cell;
        let ty = base - (fila + 0.5) * cell;
        const levantado = cap >= 2 && g.quitado;
        if (levantado) {
          const q = iq++;
          // Suben bajo el rótulo, sobre la columna de esta semana
          tx = cx(c.iSemanaHoy) + ((q % 3) - 1) * cell * 1.2;
          ty = (angosto ? 44 : 48) + Math.floor(q / 3) * cell * 1.2;
        }
        const demora = cap === 0 ? g.s * 70 + fila * 4 : 0;
        if (tc > demora) {
          g.x += (tx - g.x) * k;
          g.y += (ty - g.y) * k;
        }
        enSemana.set(g.s, (enSemana.get(g.s) ?? 0) + 1);
        const orden = enSemana.get(g.s)! - 1;
        const pasadaS = g.s < c.iSemanaHoy;
        const futura = g.s > c.iSemanaHoy;
        let a = 0.62;
        // Un solo color: la altura es lo que se lee. Lo fuerte se pinta solo al final.
        let col: readonly number[] = COLORES.suave;
        if (cap >= 1) {
          if (pasadaS) a = orden < hechos[g.s]! ? 0.95 : 0.13;
          else if (futura) a = 0.32;
          else a = 0.95;
        }
        if (levantado) {
          col = [244, 245, 241];
          a = 1;
        }
        if (cap === 3 && futura && g.fuerte) {
          col = COLORES[g.tipo];
          a = 0.45 + 0.5 * (0.5 + 0.5 * Math.sin(t * 0.005 - g.s * 0.5));
        }
        a *= 0.85 + 0.15 * Math.sin(t * 0.003 + g.fase);
        ctx.fillStyle = rgba(col, a);
        const sz = cell * 0.78;
        ctx.fillRect(g.x - sz / 2, g.y - sz / 2, sz, sz);
      }

      // Rótulos
      const tam = angosto ? 11 : 12.5;
      const ult = c.semanas[n - 1]!;
      capsula(p, "Maratón", cx(n - 1), yKm(ult.km) - 18, {
        fondo: "#f4f5f1",
        color: "#06070b",
        tam,
        alin: "der",
      });
      const yRot = angosto ? 18 : 20;
      if (cap >= 1) {
        const a = cap === 1 ? tramo(tc, 200, 700) : 1;
        ctx.globalAlpha = a;
        const xh = cx(c.iSemanaHoy);
        ctx.strokeStyle = "rgba(244,245,241,0.4)";
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(xh, yRot + 12);
        ctx.lineTo(xh, base);
        ctx.stroke();
        ctx.setLineDash([]);
        if (cap !== 2)
          capsula(p, "Estás aquí", xh, yRot, {
            fondo: "rgba(143,194,255,1)",
            color: "#06070b",
            tam,
          });
        if (cap === 1 && pasada) {
          const xp = cx(c.iSemanaHoy - 1);
          capsula(
            p,
            `Semana pasada: ${formatoNumero(pasada.hecho, 1)} de ${formatoNumero(pasada.km, 1)} km`,
            xp + colW * 0.6,
            yKm(pasada.km) - 20,
            { fondo: "rgba(19,23,34,0.95)", color: "#f4f5f1", tam, alin: "der" },
          );
        }
        ctx.globalAlpha = 1;
      }
      if (cap === 2 && c.quitados > 0) {
        const a = tramo(tc, 500, 1000);
        ctx.globalAlpha = a;
        capsula(p, `−${formatoKm(c.quitados)} hoy: amaneció cansado`, cx(c.iSemanaHoy), yRot, {
          fondo: "#f4f5f1",
          color: "#06070b",
          tam,
        });
        ctx.globalAlpha = 1;
      }
      if (cap === 3) {
        const a = tramo(tc, 300, 900);
        ctx.globalAlpha = a;
        capsula(p, "Lo fuerte, más rápido", cx(Math.round((c.iSemanaHoy + n) / 2) + 1), yRot, {
          fondo: rgba(COLORES.umbral, 1),
          color: "#06070b",
          tam,
        });
        ctx.globalAlpha = 1;
      }
    };
  });

  const recortar = (s: number) => formatoDuracion(s).replace(/:\d\d$/, "");
  return (
    <Escena
      titular="Tu temporada, de un vistazo"
      bajada="Cada columna es una semana de tu plan y cada punto, medio kilómetro. Umbral la va ajustando con lo que corres y cómo amaneces."
      estado={estado}
      capitulos={[
        {
          nombre: "El plan",
          titulo: `${c.semanas.length} semanas, ${formatoNumero(c.totalKm)} km`,
          texto:
            "Sube de a poco, baja cada 4 semanas para que el cuerpo asimile y baja al final para llegar fresco a la carrera.",
        },
        {
          nombre: "Lo hecho",
          titulo: `${c.semanasHechas} semanas corridas`,
          texto: `Lo que llega de Strava o del reloj se enciende; lo que faltó queda apagado. ${pasada ? `La semana pasada corrió ${formatoKm(pasada.hecho)} de ${formatoKm(pasada.km)}: no se recupera, se sigue.` : ""}`,
        },
        {
          nombre: "Hoy",
          titulo: `Hoy, ${formatoKm(c.quitados)} menos`,
          texto: `Amaneció cansado: el ${hoy.titulo.toLowerCase()} de ${formatoKm(hoy.km)} pasa a ${formatoKm(hoy.kmAhora)} de trote suave. Lo que sobra (blanco) sale de la semana.`,
        },
        {
          nombre: "Viene",
          titulo: `${recortar(c.carreraAntes)} → ${recortar(c.carreraAhora)}`,
          texto:
            "Sus rodajes muestran que está más en forma que al empezar: las sesiones fuertes que vienen (las que laten) se hacen más rápidas y su meta en la maratón baja.",
        },
      ]}
      visual={
        <Lienzo
          dibujar={dibujar}
          reloj={estado.reloj}
          className="h-[48vh] max-h-[440px] min-h-[320px] w-full"
          etiqueta={`Gráfico: ${c.semanas.length} semanas de plan de maratón como columnas de puntos; la altura es cuántos km se corren cada semana. Va en la semana ${c.iSemanaHoy + 1}.`}
        />
      }
    />
  );
}
