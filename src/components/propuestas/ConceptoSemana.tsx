"use client";

import { useState } from "react";
import { nombreDia } from "@/lib/entreno/fechas";
import { formatoKm, formatoNumero } from "@/lib/entreno/formato";
import { NOMBRE_CORTO, type Cuento } from "./cuento";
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

// A · Tu semana se reacomoda: la semana como columnas de puntos (1 punto = 100 m). Un mal
// despertar llega, el martes se achica y cambia de color, y lo que sobra se levanta rotulado.

type Grano = {
  d: number;
  j: number;
  x: number;
  y: number;
  quitado: boolean;
  fase: number;
};

const POR_FILA = 5;

export function ConceptoSemana({ c }: { c: Cuento }) {
  const estado = useCapitulos(4, 7000);
  const hoy = c.hoyDia;
  const totalSemana = c.semana.reduce((t, d) => t + d.km, 0);
  const diasConSesion = c.semana.filter((d) => d.km > 0).length;
  const quitados = Math.round(c.quitados * 10);

  const [dibujar] = useState(() => {
    const granos = (() => {
      let s = 5;
      const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
      const lista: Grano[] = [];
      for (const d of c.semana) {
        const n = Math.round(d.km * 10);
        const quedan = Math.round(d.kmAhora * 10);
        for (let j = 0; j < n; j++)
          lista.push({
            d: d.i,
            j,
            x: azar() * 400,
            y: -40 - azar() * 300,
            quitado: d.i === hoy.i && j >= quedan,
            fase: azar() * 6.28,
          });
      }
      return lista;
    })();

    return (p: Pincel) => {
      const { ctx, w, h, cap, tc, t } = p;
      const angosto = w < 520;
      const pad = 6;
      const colW = (w - pad * 2) / 7;
      const base = h - (angosto ? 46 : 52);
      const techo = h * 0.3;
      const maxKm = Math.max(...c.semana.map((d) => d.km));
      const filas = Math.ceil((maxKm * 10) / POR_FILA);
      const cell = Math.min((base - techo) / (filas + 1), colW / (POR_FILA + 1.6));
      const cx = (i: number) => pad + colW * (i + 0.5);
      const k = p.k(380);

      // Piso
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad, base + 2);
      ctx.lineTo(w - pad, base + 2);
      ctx.stroke();

      const foco = (d: number) => {
        if (cap === 0) return 1;
        if (cap === 3) return d === c.proximaFuerte?.i ? 1 : d === hoy.i ? 0.85 : 0.3;
        return d === hoy.i ? 1 : 0.3;
      };

      // Granos
      const quedan = Math.round(hoy.kmAhora * 10);
      for (const g of granos) {
        const fila = Math.floor(g.j / POR_FILA);
        const colm = (g.j % POR_FILA) - (POR_FILA - 1) / 2;
        let tx = cx(g.d) + colm * cell;
        let ty = base - (fila + 0.5) * cell;
        const levantado = g.quitado && cap >= 2;
        if (levantado) {
          // El trozo que sobra sube al cielo, encima de su propia columna.
          const filaTrozo = fila - Math.floor(quedan / POR_FILA);
          ty = techo * 0.55 - filaTrozo * cell;
          tx = cx(g.d) + colm * cell;
        }
        // Entrada escalonada al empezar
        const demora = cap === 0 ? g.d * 90 + fila * 12 : 0;
        if (tc > demora) {
          g.x += (tx - g.x) * k;
          g.y += (ty - g.y) * k;
        }
        const dia = c.semana[g.d]!;
        const cambiado = cap >= 2 && g.d === hoy.i;
        let col: readonly number[] = COLORES[cambiado ? dia.tipoAhora : dia.tipo];
        if (levantado) col = [244, 245, 241];
        let a = foco(g.d) * (0.82 + 0.18 * Math.sin(t * 0.003 + g.fase));
        if (levantado) a = 0.9 * tramo(tc, 0, 400) + 0.1;
        if (cap === 3 && g.d === c.proximaFuerte?.i) a *= 0.75 + 0.25 * Math.sin(t * 0.006);
        ctx.fillStyle = rgba(col, a);
        const s = cell * 0.74;
        ctx.fillRect(g.x - s / 2, g.y - s / 2, s, s);
      }

      // Rótulos de cada día
      for (const d of c.semana) {
        const x = cx(d.i);
        const cambiado = cap >= 2 && d.i === hoy.i;
        const km = cambiado ? d.kmAhora : d.km;
        const tipo = cambiado ? d.tipoAhora : d.tipo;
        const a = foco(d.i);
        texto(p, nombreDia(d.i), x, base + 18, {
          tam: angosto ? 12 : 13,
          peso: 600,
          alin: "center",
          color: `rgba(244,245,241,${0.4 + 0.6 * a})`,
        });
        texto(p, NOMBRE_CORTO[tipo], x, base + (angosto ? 34 : 38), {
          tam: angosto ? 10.5 : 12,
          alin: "center",
          color: rgba(COLORES[tipo], 0.35 + 0.65 * a),
        });
        if (km > 0) {
          const fila = Math.ceil((km * 10) / POR_FILA);
          texto(p, formatoNumero(km, km % 1 ? 1 : 0), x, base - fila * cell - 8, {
            tam: angosto ? 11 : 13,
            peso: 600,
            alin: "center",
            color: `rgba(244,245,241,${0.35 + 0.65 * a})`,
          });
        }
      }

      // Capítulo 1: la mañana, pegada al martes
      if (cap === 1) {
        const a = tramo(tc, 150, 700);
        const m = c.mananas;
        const lineas = [
          `Pulso al despertar ${m.hoy.fcReposo} · tu normal ${m.pulsoNormal}`,
          `Variabilidad del pulso ${m.hoy.vfc} · tu normal ${m.vfcNormal}`,
          `Dormiste ${formatoNumero(m.hoy.sueno ?? 0, 1)} horas`,
        ];
        const tam = angosto ? 11.5 : 13;
        ctx.font = `500 ${tam}px ${p.fuente}`;
        const ancho = Math.max(...lineas.map((l) => ctx.measureText(l).width)) + 24;
        const alto = lineas.length * tam * 1.55 + 30;
        const x0 = Math.min(w - pad - ancho, cx(hoy.i) - colW * 0.45);
        const y0 = Math.max(4, techo * 0.12);
        ctx.globalAlpha = a;
        ctx.fillStyle = "rgba(19,23,34,0.96)";
        ctx.strokeStyle = "rgba(245,181,68,0.7)";
        ctx.beginPath();
        ctx.roundRect(x0, y0, ancho, alto, 12);
        ctx.fill();
        ctx.stroke();
        texto(p, `${nombreDia(hoy.i, true)}, al despertar`, x0 + 12, y0 + 19, {
          tam: tam - 0.5,
          peso: 600,
          color: "rgba(245,181,68,1)",
        });
        lineas.forEach((l, i) =>
          texto(p, l, x0 + 12, y0 + 22 + (i + 1) * tam * 1.55, {
            tam,
            color: "rgba(244,245,241,0.95)",
          }),
        );
        // Hilo hasta la columna
        const fila = Math.ceil((hoy.km * 10) / POR_FILA);
        ctx.beginPath();
        ctx.moveTo(cx(hoy.i), y0 + alto);
        ctx.lineTo(cx(hoy.i), base - fila * cell - 22);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Capítulo 2 y 3: el trozo levantado, rotulado, y el hueco que dejó
      if (cap >= 2 && quitados > 0) {
        const a = tramo(tc, cap === 2 ? 500 : 0, cap === 2 ? 900 : 1);
        ctx.globalAlpha = a;
        // Hilo punteado entre el trozo y la columna de donde salió
        const filaQueda = Math.ceil(quedan / POR_FILA);
        ctx.strokeStyle = "rgba(244,245,241,0.45)";
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(cx(hoy.i), techo * 0.55 + cell);
        ctx.lineTo(cx(hoy.i), base - filaQueda * cell - 24);
        ctx.stroke();
        ctx.setLineDash([]);
        const xT = cx(hoy.i) + (POR_FILA / 2) * cell + 8;
        capsula(p, `${formatoKm(c.quitados)} que hoy no corres`, xT, techo * 0.55 - cell, {
          fondo: "#f4f5f1",
          color: "#06070b",
          tam: angosto ? 11 : 12.5,
          alin: "izq",
        });
        ctx.globalAlpha = 1;
      }
      if (cap === 3 && c.proximaFuerte) {
        const pf = c.proximaFuerte;
        const fila = Math.ceil((pf.km * 10) / POR_FILA);
        capsula(
          p,
          `Lo fuerte vuelve el ${nombreDia(pf.i, true)}`,
          cx(pf.i),
          base - fila * cell - 32,
          {
            fondo: rgba(COLORES[pf.tipo], 0.95),
            color: "#06070b",
            tam: angosto ? 11 : 12.5,
            alin: angosto ? "centro" : "centro",
          },
        );
      }
    };
  });

  const m = c.mananas;
  return (
    <Escena
      titular="Tu plan cambia cuando tú cambias"
      bajada="Umbral mira lo que corriste y cómo amaneciste, y reacomoda tu semana. Así se ve un martes."
      estado={estado}
      capitulos={[
        {
          nombre: "Tu semana",
          titulo: `${formatoKm(totalSemana)} en ${diasConSesion} días`,
          texto:
            "Cada punto son 100 metros. Cada columna es un día: la altura son los km y el color, el tipo de sesión.",
        },
        {
          nombre: "Amaneces",
          titulo: `${nombreDia(hoy.i, true).replace(/^./, (x) => x.toUpperCase())}: amaneciste cansado`,
          texto: `Tu reloj y tu registro de la mañana lo dicen: pulso al despertar ${m.hoy.fcReposo} (tu normal es ${m.pulsoNormal}), variabilidad baja y ${formatoNumero(m.hoy.sueno ?? 0, 1)} horas de sueño.`,
        },
        {
          nombre: "Se ajusta",
          titulo: `${formatoKm(hoy.km)} fuertes → ${formatoKm(hoy.kmAhora)} suaves`,
          texto: `El ${NOMBRE_CORTO[hoy.tipo].toLowerCase()} de hoy pasa a trote suave. Los ${formatoKm(c.quitados)} que sobran salen del día: no se cargan a otro.`,
        },
        {
          nombre: "Por qué",
          titulo: "Y te dice por qué",
          texto: `Con ${m.senales.length} señales de cansancio, una sesión fuerte rinde poco y cansa mucho. ${c.proximaFuerte ? `Lo fuerte vuelve el ${nombreDia(c.proximaFuerte.i, true)}: ${NOMBRE_CORTO[c.proximaFuerte.tipo].toLowerCase()}, ${formatoKm(c.proximaFuerte.km)}.` : ""}`,
        },
      ]}
      visual={
        <Lienzo
          dibujar={dibujar}
          reloj={estado.reloj}
          className="h-[52vh] max-h-[460px] min-h-[320px] w-full"
          etiqueta={`Gráfico: la semana del atleta de ejemplo como columnas de puntos. El ${nombreDia(hoy.i, true)} baja de ${formatoKm(hoy.km)} de ${NOMBRE_CORTO[hoy.tipo].toLowerCase()} a ${formatoKm(hoy.kmAhora)} suaves porque amaneció cansado.`}
        />
      }
    />
  );
}
