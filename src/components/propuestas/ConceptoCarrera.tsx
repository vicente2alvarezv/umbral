"use client";

import { useState } from "react";
import { formatoDuracion, formatoKm, formatoNumero, formatoRitmo } from "@/lib/entreno/formato";
import type { Cuento } from "./cuento";
import { Escena, Lienzo, capsula, texto, tramo, useCapitulos, type Pincel } from "./escena";

// D · Carrera contra tu plan viejo: dos corredores en una pista. Uno corre con los ritmos del
// día que armaste el plan; el otro, con los que muestran tus datos de hoy.

const FANTASMA = [139, 147, 163] as const;
const TU = [143, 194, 255] as const;

export function ConceptoCarrera({ c }: { c: Cuento }) {
  const estado = useCapitulos(4, 7500);
  const pa = c.ritmosAntes.umbral;
  const pn = c.ritmosAhora.umbral;
  const ventaja1k = Math.round(1000 * (1 - pn / pa));
  const difMin = Math.round((c.carreraAntes - c.carreraAhora) / 60);
  const kmAtras = 42.195 * (1 - c.carreraAhora / c.carreraAntes);
  const semanasAtras = c.iSemanaHoy;
  const hoy = c.hoyDia;
  const recortar = (s: number) => formatoDuracion(s).replace(/:\d\d$/, "");
  const mismoPulso = c.rodajes.filter((r) => r.ritmo < r.esperado).length;
  const ganancia = Math.round(
    c.rodajes.reduce((t, r) => t + (r.esperado - r.ritmo), 0) / Math.max(1, c.rodajes.length),
  );

  const [dibujar] = useState(() => {
    const vista = { current: { pista: 1, filas: 0 } };
    return (p: Pincel) => {
      const { ctx, w, h, cap, tc, t } = p;
      const angosto = w < 520;
      const pad = angosto ? 12 : 20;
      const v = vista.current;
      v.pista += ((cap === 1 ? 0 : 1) - v.pista) * p.k(250);
      v.filas += ((cap === 1 ? 1 : 0) - v.filas) * p.k(250);

      // --- La pista (capítulos 0, 2 y 3)
      if (v.pista > 0.02) {
        ctx.globalAlpha = v.pista;
        const xa = pad;
        const xb = w - pad - (angosto ? 6 : 14);
        const y1 = h * 0.36;
        const y2 = h * 0.66;
        const maraton = cap === 2;
        const hoyLento = cap === 3;
        // Tiempo de carrera simulado
        const inicio = 700;
        const durTu = 4300;
        const real = Math.max(0, tc - inicio);
        const tTu = maraton ? c.carreraAhora : pn;
        const tFan = maraton ? c.carreraAntes : pa;
        const sim = (real / durTu) * tTu;
        const fTu = hoyLento ? Math.min(1, (tc / 9000) * 0.6) : Math.min(1, sim / tTu);
        const fFan = hoyLento ? 0 : Math.min(1, sim / tFan);

        const carril = (y: number) => {
          ctx.strokeStyle = "rgba(255,255,255,0.1)";
          ctx.lineWidth = 22;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(xa, y);
          ctx.lineTo(xb, y);
          ctx.stroke();
          ctx.lineWidth = 1;
          ctx.lineCap = "butt";
        };
        carril(y1);
        carril(y2);
        // Marcas
        const marcas = maraton
          ? [
              [0, "0"],
              [0.5, "21 km"],
              [1, "42 km"],
            ]
          : [
              [0, "0"],
              [0.5, "500 m"],
              [1, "1 km"],
            ];
        for (const [f, r] of marcas as [number, string][]) {
          const x = xa + (xb - xa) * f;
          ctx.strokeStyle = f === 1 ? "rgba(244,245,241,0.7)" : "rgba(255,255,255,0.18)";
          ctx.beginPath();
          ctx.moveTo(x, y1 - 16);
          ctx.lineTo(x, y2 + 16);
          ctx.stroke();
          texto(p, r, x, y2 + 34, {
            tam: angosto ? 10.5 : 12,
            alin: f === 0 ? "left" : f === 1 ? "right" : "center",
            color: "rgba(166,173,187,0.9)",
          });
        }
        // Rótulos de carril
        const tam = angosto ? 12 : 14;
        texto(
          p,
          maraton
            ? `Con tu plan de hace ${semanasAtras} semanas`
            : `Tu plan de hace ${semanasAtras} semanas`,
          xa,
          y1 - 22,
          { tam, peso: 600, color: hoyLento ? "rgba(139,147,163,0.4)" : "rgba(139,147,163,1)" },
        );
        texto(p, maraton ? recortar(c.carreraAntes) : `${formatoRitmo(pa)}`, xb, y1 - 22, {
          tam,
          peso: 600,
          alin: "right",
          color: hoyLento ? "rgba(139,147,163,0.4)" : "rgba(139,147,163,1)",
        });
        texto(
          p,
          hoyLento
            ? "Tú, hoy martes"
            : maraton
              ? "Con tu forma de hoy"
              : "Tú, con tus datos de hoy",
          xa,
          y2 - 22,
          {
            tam,
            peso: 600,
            color: "rgba(143,194,255,1)",
          },
        );
        texto(
          p,
          hoyLento ? rango(hoy) : maraton ? recortar(c.carreraAhora) : formatoRitmo(pn),
          xb,
          y2 - 22,
          {
            tam,
            peso: 600,
            alin: "right",
            color: "rgba(143,194,255,1)",
          },
        );

        const corredor = (f: number, y: number, col: readonly number[], fuerza: number) => {
          const x = xa + (xb - xa) * f;
          const g = ctx.createLinearGradient(x - 70, y, x, y);
          g.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},0)`);
          g.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},${0.55 * fuerza})`);
          ctx.strokeStyle = g;
          ctx.lineWidth = 6;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(Math.max(xa, x - 70), y);
          ctx.lineTo(x, y);
          ctx.stroke();
          ctx.lineWidth = 1;
          ctx.lineCap = "butt";
          ctx.shadowColor = `rgba(${col[0]},${col[1]},${col[2]},0.9)`;
          ctx.shadowBlur = 14;
          ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${fuerza})`;
          ctx.beginPath();
          ctx.arc(x, y + Math.sin(t * 0.03) * (f > 0 && f < 1 ? 1.2 : 0), 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
          return x;
        };
        const xF = corredor(fFan, y1, FANTASMA, hoyLento ? 0.3 : 1);
        corredor(fTu, y2, TU, 1);

        // Al llegar: cuánto quedó atrás el plan viejo
        if (!hoyLento && fTu >= 1) {
          const a = tramo(real, durTu, durTu + 500);
          ctx.globalAlpha = v.pista * a;
          ctx.strokeStyle = "rgba(244,245,241,0.8)";
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(xF + 10, y1);
          ctx.lineTo(xb, y1);
          ctx.stroke();
          ctx.setLineDash([]);
          const rotulo = maraton
            ? `${formatoNumero(kmAtras, 1)} km atrás · ${difMin} min`
            : `${ventaja1k} m atrás · ${Math.round(pa - pn)} s por km`;
          capsula(p, rotulo, xb, y1 + 30, {
            fondo: "#f4f5f1",
            color: "#06070b",
            tam: angosto ? 11 : 12.5,
            alin: "der",
          });
        }
        if (hoyLento) {
          const a = tramo(tc, 300, 900);
          ctx.globalAlpha = v.pista * a;
          capsula(p, `Hoy: trote suave, ${formatoKm(hoy.kmAhora)}`, w / 2, h * 0.14, {
            fondo: "rgba(245,181,68,1)",
            color: "#06070b",
            tam: angosto ? 12 : 13.5,
          });
        }
        ctx.globalAlpha = 1;
      }

      // --- Los rodajes (capítulo 1): lo que esperaba el plan con ese pulso y lo que hiciste
      if (v.filas > 0.02 && c.rodajes.length) {
        ctx.globalAlpha = v.filas;
        const todos = c.rodajes.flatMap((r) => [r.ritmo, r.esperado]);
        const lento = Math.max(...todos) + 12;
        const rapido = Math.min(...todos) - 12;
        const xa = pad;
        const xb = w - pad;
        const X = (s: number) => xa + ((lento - s) / (lento - rapido)) * (xb - xa);
        const yTop = h * 0.14;
        const paso = (h * 0.74) / c.rodajes.length;
        c.rodajes.forEach((r, i) => {
          const y = yTop + paso * (i + 0.6);
          const a = tramo(tc, i * 260, i * 260 + 500);
          ctx.globalAlpha = v.filas * a;
          texto(p, `Rodaje de ${formatoKm(r.km)} · pulso ${r.pulso}`, xa, y - 14, {
            tam: angosto ? 11 : 12.5,
            color: "rgba(166,173,187,1)",
          });
          const x0 = X(r.esperado);
          const x1 = x0 + (X(r.ritmo) - x0) * tramo(tc, i * 260 + 300, i * 260 + 1000);
          ctx.strokeStyle = "rgba(143,194,255,0.8)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x0, y);
          ctx.lineTo(x1, y);
          ctx.stroke();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = "rgba(139,147,163,1)";
          ctx.beginPath();
          ctx.arc(x0, y, 6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.lineWidth = 1;
          ctx.fillStyle = "rgba(143,194,255,1)";
          ctx.beginPath();
          ctx.arc(x1, y, 6, 0, Math.PI * 2);
          ctx.fill();
          if (i === 0) {
            texto(p, "esperado", x0, y + 20, {
              tam: 10.5,
              alin: "center",
              color: "rgba(139,147,163,1)",
            });
            texto(p, "real", x1, y + 20, {
              tam: 10.5,
              alin: "center",
              color: "rgba(143,194,255,1)",
            });
          }
          texto(p, formatoRitmo(r.ritmo), Math.min(xb, x1 + 12), y + 4, {
            tam: angosto ? 11 : 12,
            peso: 600,
            alin: x1 + 60 > xb ? "right" : "left",
            color: "rgba(244,245,241,0.95)",
          });
        });
        ctx.globalAlpha = v.filas;
        texto(p, "← más lento", xa, h - 10, { tam: 11, color: "rgba(166,173,187,0.9)" });
        texto(p, "más rápido →", xb, h - 10, {
          tam: 11,
          alin: "right",
          color: "rgba(166,173,187,0.9)",
        });
        ctx.globalAlpha = 1;
      }
    };
  });

  return (
    <Escena
      titular="Tus ritmos se mueven contigo"
      bajada={`Umbral corre tu plan contra tus datos. Aquí, el mismo atleta: con los ritmos del día que empezó y con los de hoy.`}
      estado={estado}
      capitulos={[
        {
          nombre: "1 km",
          titulo: `${Math.round(pa - pn)} segundos más rápido por km`,
          texto: `Hace ${semanasAtras} semanas su ritmo de umbral (el más rápido que aguanta una hora) era ${formatoRitmo(pa)}. Con sus datos de hoy es ${formatoRitmo(pn)}.`,
        },
        {
          nombre: "Cómo",
          titulo: "Mismo pulso, más rápido",
          texto: `En ${mismoPulso} de sus últimos ${c.rodajes.length} rodajes fue más rápido de lo que el plan esperaba con ese pulso (${ganancia} s por km en promedio). Eso es estar más en forma.`,
        },
        {
          nombre: "Maratón",
          titulo: `${recortar(c.carreraAntes)} → ${recortar(c.carreraAhora)}`,
          texto: `Con su forma de hoy, la maratón le da ${difMin} minutos menos. Las sesiones que vienen se hacen a los ritmos nuevos.`,
        },
        {
          nombre: "Hoy",
          titulo: "Pero hoy, suave",
          texto: `Estar más en forma no es ir fuerte todos los días. Hoy amaneció cansado (pulso ${c.mananas.hoy.fcReposo}, ${formatoNumero(c.mananas.hoy.sueno ?? 0, 1)} h de sueño): el umbral de ${formatoKm(hoy.km)} pasa a ${formatoKm(hoy.kmAhora)} de trote suave.`,
        },
      ]}
      visual={
        <Lienzo
          dibujar={dibujar}
          reloj={estado.reloj}
          className="h-[46vh] max-h-[420px] min-h-[300px] w-full"
          etiqueta={`Animación: dos corredores. Con el plan de hace ${semanasAtras} semanas corre a ${formatoRitmo(pa)}; con sus datos de hoy, a ${formatoRitmo(pn)}. En la maratón: ${recortar(c.carreraAntes)} contra ${recortar(c.carreraAhora)}.`}
        />
      }
    />
  );
}

function rango(d: { ritmoAhora?: { min: number; max: number } }) {
  const r = d.ritmoAhora;
  return r ? `${formatoRitmo(r.min, false)}–${formatoRitmo(r.max)}` : "";
}
