"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";

// Piezas comunes de las propuestas: capítulos que avanzan solos (con pausa), un lienzo que
// se dibuja por tiempo real (no por cuadro) y el marco de cada escena.

export type Capitulo = { nombre: string; titulo: string; texto: ReactNode };

export type Reloj = {
  /** Capítulo actual. */
  cap: number;
  /** performance.now() cuando empezó el capítulo. */
  desde: number;
  reducir: boolean;
};

export function useCapitulos(n: number, duracion = 7000) {
  // Solo se usa en el navegador (las propuestas no se dibujan en el servidor).
  const [reducir] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [cap, setCap] = useState(0);
  const [pausa, setPausa] = useState(reducir);
  const [progreso, setProgreso] = useState(0);
  const reloj = useRef<Reloj>({ cap: 0, desde: 0, reducir });

  useEffect(() => {
    reloj.current.cap = cap;
    reloj.current.desde = performance.now();
  }, [cap]);

  useEffect(() => {
    if (pausa) return;
    let raf = 0;
    let base = performance.now();
    const paso = (t: number) => {
      const p = (t - base) / duracion;
      setProgreso(Math.round(Math.min(1, p) * 40) / 40);
      if (p >= 1) {
        base = t;
        setCap((c) => (c + 1) % n);
      }
      raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [pausa, n, duracion, cap]);

  return {
    cap,
    pausa,
    progreso,
    reloj,
    ir: (i: number) => {
      setCap(i);
      setPausa(true);
    },
    alternar: () => setPausa((p) => !p),
  };
}

export type Pincel = {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  /** ms desde que empezó el capítulo */
  tc: number;
  /** ms totales */
  t: number;
  dt: number;
  cap: number;
  reducir: boolean;
  /** Paso de un resorte con tiempo de respuesta tau (ms). */
  k: (tau: number) => number;
  fuente: string;
};

/**
 * Lienzo 2D que se redibuja con el tiempo real. `dibujar` debe ser estable (créala con
 * useState(() => …)): guarda su propio estado de animación dentro.
 */
export function Lienzo({
  dibujar,
  reloj,
  className,
  etiqueta,
  children,
}: {
  dibujar: (p: Pincel) => void;
  reloj: RefObject<Reloj>;
  className?: string;
  etiqueta: string;
  children?: ReactNode;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = lienzo.current;
    const cont = caja.current;
    if (!cv || !cont) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const fuente = getComputedStyle(document.body).fontFamily;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = 0;
    let h = 0;
    const medir = () => {
      const r = cont.getBoundingClientRect();
      w = r.width;
      h = r.height;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(cont);
    let previo = performance.now();
    let raf = 0;
    const cuadro = (t: number) => {
      const dt = Math.min(1500, Math.max(0, t - previo));
      previo = t;
      const r = reloj.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      dibujar({
        ctx,
        w,
        h,
        tc: r.reducir ? 1e6 : t - r.desde,
        t: r.reducir ? 0 : t,
        dt,
        cap: r.cap,
        reducir: r.reducir,
        k: (tau) => (r.reducir ? 1 : 1 - Math.exp(-dt / tau)),
        fuente,
      });
      raf = requestAnimationFrame(cuadro);
    };
    raf = requestAnimationFrame(cuadro);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [dibujar, reloj]);

  return (
    <div ref={caja} className={`relative ${className ?? ""}`} role="img" aria-label={etiqueta}>
      <canvas ref={lienzo} className="absolute inset-0 size-full" />
      {children}
    </div>
  );
}

export function Escena({
  titular,
  bajada,
  capitulos,
  estado,
  visual,
}: {
  titular: string;
  bajada: string;
  capitulos: Capitulo[];
  estado: ReturnType<typeof useCapitulos>;
  visual: ReactNode;
}) {
  const c = capitulos[estado.cap]!;
  return (
    <section className="mx-auto max-w-6xl px-4 pt-6 md:px-6 md:pt-10">
      <h2 className="mx-auto max-w-3xl text-center text-[1.9rem] leading-[1.08] font-semibold tracking-[-0.04em] sm:text-5xl">
        {titular}
      </h2>
      <p className="mx-auto mt-3 hidden max-w-2xl text-center leading-relaxed text-text-muted sm:block sm:text-lg">
        {bajada}
      </p>
      <div className="mt-5 grid items-center gap-4 md:mt-8 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)] md:gap-8">
        <div className="order-1 md:order-2">{visual}</div>
        <div className="order-2 md:order-1">
          <p className="cifra text-[1.6rem] leading-tight font-semibold tracking-[-0.03em] sm:text-3xl">
            {c.titulo}
          </p>
          <div className="mt-2 min-h-[6.5em] leading-relaxed text-text-muted" aria-live="polite">
            {c.texto}
          </div>
          <div className="mt-4 flex items-center gap-2">
            <div className="grid flex-1 grid-cols-4 gap-1" role="tablist" aria-label="Capítulos">
              {capitulos.map((x, i) => (
                <button
                  key={x.nombre}
                  type="button"
                  role="tab"
                  aria-selected={i === estado.cap}
                  onClick={() => estado.ir(i)}
                  className="relative min-h-11 overflow-hidden rounded-full border border-border-strong px-1 text-[0.8rem] font-medium whitespace-nowrap text-text-muted aria-selected:border-text aria-selected:bg-text aria-selected:text-bg sm:text-sm"
                >
                  {x.nombre}
                  {i === estado.cap && !estado.pausa ? (
                    <span
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-volt"
                      style={{ transform: `scaleX(${estado.progreso})`, transformOrigin: "left" }}
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={estado.alternar}
              className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border-strong"
              aria-label={estado.pausa ? "Seguir la animación" : "Pausar la animación"}
            >
              {estado.pausa ? (
                <Play aria-hidden="true" className="size-4" />
              ) : (
                <Pause aria-hidden="true" className="size-4" />
              )}
            </button>
          </div>
          <p className="mt-3 text-xs text-text-subtle">
            Atleta de ejemplo con datos inventados. Las cifras las calcula el mismo motor que arma
            tu plan.
          </p>
        </div>
      </div>
    </section>
  );
}

// Utilidades de dibujo
export const COLORES = {
  suave: [79, 156, 240],
  largo: [143, 194, 255],
  rectas: [79, 156, 240],
  ritmo: [63, 214, 143],
  umbral: [245, 181, 68],
  series: [255, 107, 122],
  carrera: [244, 245, 241],
  descanso: [125, 135, 153],
} as const;

export const rgba = (c: readonly number[], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

export function texto(
  p: Pincel,
  s: string,
  x: number,
  y: number,
  o: {
    tam?: number;
    peso?: number;
    color?: string;
    alin?: CanvasTextAlign;
    base?: CanvasTextBaseline;
  } = {},
) {
  const { ctx } = p;
  ctx.font = `${o.peso ?? 500} ${o.tam ?? 12}px ${p.fuente}`;
  ctx.fillStyle = o.color ?? "rgba(244,245,241,0.92)";
  ctx.textAlign = o.alin ?? "left";
  ctx.textBaseline = o.base ?? "alphabetic";
  ctx.fillText(s, x, y);
}

/** Cápsula con texto (rótulo pegado a algo). Devuelve su ancho. */
export function capsula(
  p: Pincel,
  s: string,
  x: number,
  y: number,
  o: { fondo: string; color: string; tam?: number; alin?: "izq" | "centro" | "der" },
) {
  const { ctx } = p;
  const tam = o.tam ?? 12;
  ctx.font = `600 ${tam}px ${p.fuente}`;
  const ancho = ctx.measureText(s).width + tam * 1.3;
  const alto = tam * 2;
  // Nunca se sale del lienzo
  const x0 = Math.max(
    4,
    Math.min(p.w - ancho - 4, o.alin === "der" ? x - ancho : o.alin === "izq" ? x : x - ancho / 2),
  );
  ctx.fillStyle = o.fondo;
  ctx.beginPath();
  ctx.roundRect(x0, y - alto / 2, ancho, alto, alto / 2);
  ctx.fill();
  ctx.fillStyle = o.color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(s, x0 + ancho / 2, y + 0.5);
  return ancho;
}

/** Suavizado 0→1 entre a y b ms. */
export function tramo(t: number, a: number, b: number) {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}
