"use client";

import { useMemo, useState } from "react";
import { nombreDia } from "@/lib/entreno/fechas";
import { formatoKm, formatoNumero } from "@/lib/entreno/formato";
import { NOMBRE_CORTO, type Cuento } from "./cuento";
import { Escena, Lienzo, capsula, texto, tramo, useCapitulos, type Pincel } from "./escena";

// B · Tu normal: cada mañana es un punto. Las últimas 4 semanas dibujan lo normal para ti;
// el punto de hoy cae afuera y la sesión cambia.

type Fila = {
  nombre: string;
  unidad: string;
  min: number;
  max: number;
  valores: number[];
  hoy: number;
  /** Umbral desde el que el motor lo cuenta como señal. */
  alerta: number;
  /** true si lo malo es estar sobre el umbral (pulso); false si es estar bajo (variabilidad, sueño). */
  altoEsMalo: boolean;
  normal: number;
  rotuloNormal: string;
  rotuloAlerta: string;
  fmt: (x: number) => string;
};

const AMBAR = "rgba(245,181,68,1)";

export function ConceptoNormal({ c }: { c: Cuento }) {
  const estado = useCapitulos(4, 7000);
  const m = c.mananas;
  const hoy = c.hoyDia;

  const filas = useMemo<Fila[]>(
    () => [
      {
        nombre: "Pulso al despertar",
        unidad: "latidos por minuto",
        min: 44,
        max: 62,
        valores: m.pulsos,
        hoy: m.hoy.fcReposo ?? 0,
        alerta: m.pulsoAlerta,
        altoEsMalo: true,
        normal: m.pulsoNormal,
        rotuloNormal: `tu normal ${m.pulsoNormal}`,
        rotuloAlerta: `alto desde ${m.pulsoAlerta}`,
        fmt: (x) => String(Math.round(x)),
      },
      {
        nombre: "Variabilidad del pulso",
        unidad: "milisegundos, la mide tu reloj de noche",
        min: 35,
        max: 105,
        valores: m.vfcs,
        hoy: m.hoy.vfc ?? 0,
        alerta: m.vfcAlerta,
        altoEsMalo: false,
        normal: m.vfcNormal,
        rotuloNormal: `tu normal ${m.vfcNormal}`,
        rotuloAlerta: `baja si es menos de ${m.vfcAlerta}`,
        fmt: (x) => String(Math.round(x)),
      },
      {
        nombre: "Horas de sueño",
        unidad: "horas",
        min: 4.5,
        max: 9,
        valores: m.suenos,
        hoy: m.hoy.sueno ?? 0,
        alerta: m.suenoAlerta,
        altoEsMalo: false,
        normal: m.suenoNormal,
        rotuloNormal: `tu normal ${formatoNumero(m.suenoNormal, 1)}`,
        rotuloAlerta: `poco si es menos de ${formatoNumero(m.suenoAlerta, 1)}`,
        fmt: (x) => formatoNumero(x, 1),
      },
    ],
    [m],
  );

  const [dibujar] = useState(() => {
    let s = 3;
    const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const vaivenes = filas.map((f) => f.valores.map(() => ({ dy: azar() - 0.5, a: 0 })));
    const caida = { current: filas.map(() => ({ y: -60 })) };

    return (p: Pincel) => {
      const { ctx, w, h, cap, tc } = p;
      const angosto = w < 520;
      const pad = angosto ? 10 : 18;
      const altoFila = h / 3;
      const k = p.k(300);
      const atenuar = cap === 3 ? 0.35 : 1;

      filas.forEach((f, i) => {
        const y0 = i * altoFila;
        const eje = y0 + altoFila * 0.66;
        const X = (v: number) => pad + ((v - f.min) / (f.max - f.min)) * (w - pad * 2);
        ctx.globalAlpha = atenuar;

        texto(p, f.nombre, pad, y0 + (angosto ? 20 : 24), { tam: angosto ? 14 : 16, peso: 600 });
        texto(p, f.unidad, pad, y0 + (angosto ? 36 : 42), {
          tam: angosto ? 10.5 : 12,
          color: "rgba(166,173,187,0.9)",
        });

        // Zona "fuera de lo normal" y su límite (lo que usa el motor)
        const aparece = cap >= 1 ? tramo(tc, cap === 1 ? 100 : 0, cap === 1 ? 700 : 1) : 0;
        if (aparece > 0) {
          const xa = X(f.alerta);
          ctx.fillStyle = `rgba(245,181,68,${0.1 * aparece})`;
          if (f.altoEsMalo) ctx.fillRect(xa, eje - 18, w - pad - xa, 36);
          else ctx.fillRect(pad, eje - 18, xa - pad, 36);
          ctx.strokeStyle = `rgba(245,181,68,${0.7 * aparece})`;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(xa, eje - 20);
          ctx.lineTo(xa, eje + 20);
          ctx.stroke();
          ctx.setLineDash([]);
          texto(p, f.rotuloAlerta, f.altoEsMalo ? xa + 4 : xa - 4, eje + 31, {
            tam: angosto ? 10.5 : 11.5,
            color: `rgba(245,181,68,${aparece})`,
            alin: f.altoEsMalo ? "left" : "right",
          });
          // Marca de "tu normal"
          const xn = X(f.normal);
          ctx.strokeStyle = `rgba(244,245,241,${0.55 * aparece})`;
          ctx.beginPath();
          ctx.moveTo(xn, eje - 22);
          ctx.lineTo(xn, eje + 22);
          ctx.stroke();
          texto(p, f.rotuloNormal, xn, eje - 26, {
            tam: angosto ? 10.5 : 11.5,
            alin: "center",
            color: `rgba(244,245,241,${0.85 * aparece})`,
          });
        }

        // Eje
        ctx.strokeStyle = "rgba(255,255,255,0.12)";
        ctx.beginPath();
        ctx.moveTo(pad, eje);
        ctx.lineTo(w - pad, eje);
        ctx.stroke();

        // Las mañanas anteriores, una a una
        f.valores.forEach((v, j) => {
          const vv = vaivenes[i]![j]!;
          const meta = cap === 0 ? (tc > j * 90 + i * 120 ? 1 : 0) : 1;
          vv.a += (meta - vv.a) * k;
          ctx.fillStyle = `rgba(143,194,255,${0.75 * vv.a})`;
          ctx.beginPath();
          ctx.arc(X(v), eje + vv.dy * 16, angosto ? 3 : 3.6, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;

        // Hoy: cae desde arriba y queda afuera
        const cd = caida.current[i]!;
        const metaY = cap >= 2 ? 0 : -60;
        const demora = cap === 2 ? i * 350 : 0;
        if (cap < 2) cd.y = -60;
        else if (tc > demora) cd.y += (metaY - cd.y) * p.k(260);
        if (cap >= 2) {
          const yh = eje + cd.y;
          const xh = X(Math.min(f.max, Math.max(f.min, f.hoy)));
          const fuera = f.altoEsMalo ? f.hoy >= f.alerta : f.hoy < f.alerta;
          const color = fuera ? AMBAR : "rgba(63,214,143,1)";
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(xh, yh, angosto ? 7 : 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#06070b";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.lineWidth = 1;
          if (cd.y > -8) {
            const izquierda = xh > w * 0.6;
            capsula(p, `hoy ${f.fmt(f.hoy)}`, xh + (izquierda ? -14 : 14), yh, {
              fondo: color,
              color: "#06070b",
              tam: angosto ? 11 : 12,
              alin: izquierda ? "der" : "izq",
            });
          }
        }
      });
    };
  });

  const fuera = m.senales.length;
  const capitulos = [
    {
      nombre: "Mañanas",
      titulo: "Cada mañana, tres datos",
      texto:
        "Tu reloj mide el pulso al despertar, la variabilidad del pulso y el sueño (o los anotas en 10 segundos). Cada punto azul es una mañana de las últimas 4 semanas.",
    },
    {
      nombre: "Tu normal",
      titulo: "Esto es lo normal para ti",
      texto: `No hay un número correcto para todos: Umbral te compara contigo. Pulso al despertar ${m.pulsoNormal}, variabilidad ${m.vfcNormal}, sueño ${formatoNumero(m.suenoNormal, 1)} horas. Lo ámbar es salirse de eso.`,
    },
    {
      nombre: "Hoy",
      titulo: `Hoy, ${fuera} de 3 fuera de lo normal`,
      texto: `${m.senales.join(". ")}.`,
    },
    {
      nombre: "Tu plan",
      titulo: "Entonces hoy, suave",
      texto: `Tocaba ${NOMBRE_CORTO[hoy.tipo].toLowerCase()} de ${formatoKm(hoy.km)}. Con el cuerpo cansado rinde poco y aumenta el riesgo de lesión: pasa a ${formatoKm(hoy.kmAhora)} de trote suave. Mañana se vuelve a mirar.`,
    },
  ];

  return (
    <Escena
      titular="Umbral sabe qué es normal para ti"
      bajada="Cada mañana compara tu pulso, tu variabilidad y tu sueño con tus últimas 4 semanas. Si algo se sale, tu sesión cambia."
      estado={estado}
      capitulos={capitulos}
      visual={
        <Lienzo
          dibujar={dibujar}
          reloj={estado.reloj}
          className="h-[52vh] max-h-[460px] min-h-[340px] w-full"
          etiqueta={`Gráfico: las mañanas de las últimas 4 semanas del atleta de ejemplo. Hoy su pulso al despertar es ${m.hoy.fcReposo} (normal ${m.pulsoNormal}), su variabilidad ${m.hoy.vfc} (normal ${m.vfcNormal}) y durmió ${formatoNumero(m.hoy.sueno ?? 0, 1)} horas.`}
        >
          <div
            className="absolute inset-x-2 top-1/2 -translate-y-1/2 rounded-2xl border border-border-strong bg-surface-2/95 p-4 sm:inset-x-10 sm:p-5"
            style={{ opacity: estado.cap === 3 ? 1 : 0, pointerEvents: "none" }}
            aria-hidden={estado.cap !== 3}
          >
            <p className="etiqueta">Tu sesión de hoy · {nombreDia(hoy.i, true)}</p>
            <div className="mt-3 flex items-center gap-3">
              <div className="min-w-0 flex-1 text-text-subtle line-through decoration-2">
                <p className="text-sm">{NOMBRE_CORTO[hoy.tipo]}</p>
                <p className="cifra text-2xl font-semibold">{formatoKm(hoy.km)}</p>
              </div>
              <span aria-hidden="true" className="text-2xl text-text-muted">
                →
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-[#4f9cf0]">Trote suave</p>
                <p className="cifra text-2xl font-semibold">{formatoKm(hoy.kmAhora)}</p>
              </div>
            </div>
            <p className="mt-3 text-sm text-text-muted">
              Porque {fuera} de tus 3 datos de la mañana salieron de lo normal.
            </p>
          </div>
        </Lienzo>
      }
    />
  );
}
