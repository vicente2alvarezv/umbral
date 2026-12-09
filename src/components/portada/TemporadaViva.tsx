"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { analizar } from "@/lib/entreno/ajustes";
import { atletaDeEjemplo } from "@/lib/entreno/demo";
import { diasEntre, diaSemana, hoyLocal, lunesDe, sumarDias } from "@/lib/entreno/fechas";
import { formatoDuracion, formatoKm, formatoNumero } from "@/lib/entreno/formato";
import { DISTANCIAS, type TipoSesion } from "@/lib/entreno/tipos";
import { predecirTiempo } from "@/lib/entreno/vdot";
import { useEnCliente } from "@/lib/cliente";

// La temporada completa de un maratón en 3D: cada punto es un kilómetro del plan
// (semanas de izquierda a derecha, días en profundidad). Los números salen del motor real,
// corriendo sobre el atleta de ejemplo.

const COLOR: Record<TipoSesion, [number, number, number]> = {
  suave: [120, 170, 255],
  rectas: [120, 170, 255],
  largo: [150, 195, 255],
  ritmo: [63, 214, 143],
  umbral: [245, 181, 68],
  series: [255, 107, 122],
  carrera: [212, 255, 58],
  descanso: [125, 135, 153],
};

type Particula = {
  x: number;
  y: number;
  z: number;
  tx: number;
  ty: number;
  tz: number;
  color: [number, number, number];
  colorHoy?: [number, number, number];
  hecha: boolean;
  hoy: boolean;
  aMonton: boolean;
  clave: boolean;
  fase: number;
};

const DURACION = 6500;

function useHistoria() {
  return useMemo(() => {
    const hoyReal = hoyLocal();
    // El ejemplo se cuenta desde el martes de esta semana: el día de su sesión de umbral.
    const hoy = sumarDias(lunesDe(hoyReal), 1);
    const datos = atletaDeEjemplo(hoy);
    const a = analizar({ ...datos, hoy });
    const original = datos.plan;
    const sesionHoy = a.sesiones.find((s) => s.fecha === hoy);
    const origHoy = original.semanas.flatMap((s) => s.sesiones).find((s) => s.fecha === hoy);
    const quitados = Math.max(0, Math.round((origHoy?.km ?? 0) - (sesionHoy?.km ?? 0)));
    const total = original.semanas.reduce((t, s) => t + s.km, 0);
    const hechos = datos.actividades
      .filter((x) => diasEntre(original.semanas[0]!.inicio, x.inicio.slice(0, 10)) >= 0)
      .reduce((t, x) => t + x.distanciaM / 1000, 0);
    const chequeo = datos.chequeos.find((c) => c.fecha === hoy);
    const antes = predecirTiempo(original.vdot, DISTANCIAS["42k"].metros);
    return {
      hoy,
      plan: original,
      analisis: a,
      sesionHoy,
      origHoy,
      quitados,
      total,
      hechos,
      chequeo,
      antes,
      despues: a.prediccion,
      semanas: original.semanas.length,
    };
  }, []);
}

export function TemporadaViva() {
  const enCliente = useEnCliente();
  if (!enCliente)
    return (
      <div className="h-[46vh] min-h-[300px] sm:h-[58vh] sm:max-h-[640px]" aria-hidden="true" />
    );
  return <Temporada />;
}

function Temporada() {
  const h = useHistoria();
  const lienzo = useRef<HTMLCanvasElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  const etiquetaHoy = useRef<HTMLSpanElement>(null);
  const etiquetaCarrera = useRef<HTMLSpanElement>(null);
  const etiquetaMonton = useRef<HTMLSpanElement>(null);
  const [capitulo, setCapitulo] = useState(0);
  const [pausa, setPausa] = useState(false);
  const [progreso, setProgreso] = useState(0);
  const estado = useRef({
    capitulo: 0,
    pausa: false,
    t0: 0,
    yawExtra: 0,
    arrastre: null as null | { x: number; yaw: number },
  });

  useEffect(() => {
    estado.current.capitulo = capitulo;
    estado.current.t0 = performance.now();
  }, [capitulo]);
  useEffect(() => {
    estado.current.pausa = pausa;
    estado.current.t0 = performance.now();
  }, [pausa]);

  useEffect(() => {
    const cv = lienzo.current;
    const cont = caja.current;
    if (!cv || !cont) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Partículas: una por kilómetro planificado.
    const n = h.plan.semanas.length;
    const azar = (() => {
      let s = 11;
      return () => (s = (s * 16807) % 2147483647) / 2147483647;
    })();
    const ps: Particula[] = [];
    h.plan.semanas.forEach((sem, i) => {
      for (const s of sem.sesiones) {
        const d = diaSemana(s.fecha);
        const viva = h.analisis.sesiones.find((x) => x.id === s.id);
        const hecha = viva?.estado === "hecha" || viva?.estado === "parcial";
        const esHoy = s.fecha === h.hoy;
        const kms = Math.max(1, Math.round(s.km));
        // Tres granos por kilómetro: columnas densas que se leen como volumen.
        for (let g = 0; g < kms * 3; g++) {
          const k = Math.floor(g / 3);
          const tx = (i - (n - 1) / 2) * 0.62 + (azar() - 0.5) * 0.16;
          const tz = (d - 3) * 0.36 + (azar() - 0.5) * 0.16;
          const ty = k * 0.105 + (g % 3) * 0.035 + 0.03;
          const r = 6 + azar() * 6;
          const th = azar() * Math.PI * 2;
          const ph = Math.acos(2 * azar() - 1);
          ps.push({
            x: reducir ? tx : r * Math.sin(ph) * Math.cos(th),
            y: reducir ? ty : r * Math.cos(ph) + 2,
            z: reducir ? tz : r * Math.sin(ph) * Math.sin(th),
            tx,
            ty,
            tz,
            color: COLOR[s.tipo],
            colorHoy: esHoy ? COLOR.suave : undefined,
            hecha,
            hoy: esHoy,
            aMonton: esHoy && k >= kms - h.quitados,
            clave: s.clave && (s.tipo === "umbral" || s.tipo === "series" || s.tipo === "ritmo"),
            fase: azar() * Math.PI * 2,
          });
        }
      }
    });
    const iHoy = h.plan.semanas.findIndex(
      (s) => diasEntre(s.inicio, h.hoy) >= 0 && diasEntre(s.inicio, h.hoy) < 7,
    );
    const xHoy = (iHoy - (n - 1) / 2) * 0.62;
    const zHoy = (diaSemana(h.hoy) - 3) * 0.36;
    const xCarrera = ((n - 1) / 2) * 0.62;
    // Montón de lo que se movió: delante de la columna de hoy.
    let m = 0;
    for (const p of ps)
      if (p.aMonton) {
        const ang = m * 2.4;
        const rad = 0.06 + Math.sqrt(m) * 0.045;
        p.fase = m++;
        (p as Particula & { mx: number; mz: number; my: number }).mx = xHoy + Math.cos(ang) * rad;
        (p as Particula & { mx: number; mz: number; my: number }).mz =
          2.1 + Math.sin(ang) * rad * 0.6;
        (p as Particula & { mx: number; mz: number; my: number }).my =
          0.03 + Math.max(0, 0.3 - rad) * 0.9;
      }

    // Encuadre: cuánto ocupa la temporada en pantalla (con escala 1) en todo el vaivén del giro,
    // incluidas las etiquetas. Con eso se elige la escala y el centro para que quepa completa.
    const PITCH = 0.42;
    const DIST = 16;
    const caja0 = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
    for (const yaw of [-0.84, -0.73, -0.62, -0.51, -0.4]) {
      const [c, s, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(PITCH), Math.sin(PITCH)];
      const puntos: [number, number, number][] = ps.map((p) => [p.tx, p.ty, p.tz]);
      puntos.push([xCarrera + 0.6, 2.6, 1.08], [xHoy, 3.3, zHoy], [xHoy, 0, 2.4]);
      for (const [x, y, z] of puntos) {
        const xr = x * c - z * s;
        const zr = x * s + z * c;
        const yv = y * cp - zr * sp;
        const k = DIST / (DIST + y * sp + zr * cp);
        caja0.x0 = Math.min(caja0.x0, xr * k);
        caja0.x1 = Math.max(caja0.x1, xr * k);
        caja0.y0 = Math.min(caja0.y0, yv * k);
        caja0.y1 = Math.max(caja0.y1, yv * k);
      }
    }

    let ancho = 0;
    let alto = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const medir = () => {
      const r = cont.getBoundingClientRect();
      ancho = r.width;
      alto = r.height;
      cv.width = Math.round(ancho * dpr);
      cv.height = Math.round(alto * dpr);
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(cont);

    let previo = performance.now();
    let raf = 0;
    const cuadro = (t: number) => {
      const dt = Math.min(1500, t - previo);
      previo = t;
      const est = estado.current;
      const cap = est.capitulo;
      if (!est.pausa && !reducir) {
        const p = (t - est.t0) / DURACION;
        setProgreso(Math.round(Math.min(1, p) * 40) / 40);
        if (p >= 1) {
          est.t0 = t;
          setCapitulo((c) => (c + 1) % 4);
        }
      }
      const k = reducir ? 1 : 1 - Math.exp(-dt / 420);
      const yaw = -0.62 + (reducir ? 0 : Math.sin(t * 0.00012) * 0.22) + est.yawExtra;
      const pitch = PITCH;
      const angosto = ancho < 640;
      const esc = Math.min(
        (ancho * (angosto ? 0.94 : 0.88)) / (caja0.x1 - caja0.x0),
        (alto * 0.9) / (caja0.y1 - caja0.y0),
      );
      const cx = ancho / 2 - ((caja0.x0 + caja0.x1) / 2) * esc;
      const cy = alto / 2 + ((caja0.y0 + caja0.y1) / 2) * esc;
      const cyw = Math.cos(yaw);
      const syw = Math.sin(yaw);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const dist = DIST;
      const proy = (x: number, y: number, z: number) => {
        const xr = x * cyw - z * syw;
        const zr = x * syw + z * cyw;
        const yv = y * cp - zr * sp;
        const zv = y * sp + zr * cp;
        const s = dist / (dist + zv);
        return [cx + xr * esc * s, cy - yv * esc * s, s] as const;
      };

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, ancho, alto);
      // Piso: una línea por semana, muy tenue.
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = "rgba(255,255,255,0.05)";
      ctx.lineWidth = 1;
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 0.62;
        const a = proy(x, 0, -1.25);
        const b = proy(x, 0, 1.25);
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = "lighter";
      const pulso = 0.5 + 0.5 * Math.sin(t * 0.004);
      for (const p of ps) {
        const extra = p as Particula & { mx?: number; my?: number; mz?: number };
        const alMonton = cap >= 2 && p.aMonton;
        const tx = alMonton ? extra.mx! : p.tx;
        const ty = alMonton ? extra.my! : p.ty;
        const tz = alMonton ? extra.mz! : p.tz;
        p.x += (tx - p.x) * k;
        p.y += (ty - p.y) * k;
        p.z += (tz - p.z) * k;
        const [sx, sy, s] = proy(p.x, p.y, p.z);
        let alfa = 0.55;
        if (cap >= 1) alfa = p.hecha ? 0.95 : 0.22;
        if (cap >= 2 && p.hoy) alfa = 0.95;
        let c = p.color;
        if (cap >= 2 && p.hoy) c = alMonton ? [255, 255, 255] : (p.colorHoy ?? c);
        if (cap === 3 && p.clave && !p.hecha)
          alfa = 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.005 + p.tx * 2));
        if (cap >= 2 && p.hoy && !alMonton) alfa = 0.75 + 0.25 * pulso;
        const tam = (angosto ? 2.1 : 2.4) * s;
        ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${alfa})`;
        ctx.fillRect(sx - tam / 2, sy - tam / 2, tam, tam);
      }
      // Etiquetas HTML ubicadas con la proyección.
      const poner = (el: HTMLElement | null, x: number, y: number, z: number, visible: boolean) => {
        if (!el) return;
        const [sx, sy] = proy(x, y, z);
        el.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -100%)`;
        el.style.opacity = visible ? "1" : "0";
      };
      poner(etiquetaHoy.current, xHoy, 3.0, zHoy, cap >= 1);
      poner(etiquetaCarrera.current, xCarrera, 2.2, (6 - 3) * 0.36, true);
      poner(etiquetaMonton.current, xHoy, 0.75, 2.1, cap >= 2 && h.quitados > 0);
      raf = requestAnimationFrame(cuadro);
    };
    raf = requestAnimationFrame(cuadro);

    const abajo = (e: PointerEvent) => {
      estado.current.arrastre = { x: e.clientX, yaw: estado.current.yawExtra };
    };
    const mover = (e: PointerEvent) => {
      const a = estado.current.arrastre;
      if (a)
        estado.current.yawExtra = Math.max(-1.1, Math.min(1.1, a.yaw + (e.clientX - a.x) * 0.006));
    };
    const arriba = () => {
      estado.current.arrastre = null;
    };
    cv.addEventListener("pointerdown", abajo);
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", arriba);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      cv.removeEventListener("pointerdown", abajo);
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", arriba);
    };
  }, [h]);

  const sueno = h.chequeo?.sueno?.toLocaleString("es-CL") ?? "—";
  const capitulos = [
    {
      nombre: "Plan",
      titulo: `${h.semanas} semanas hasta su maratón`,
      texto: `Cada punto es un kilómetro: ${formatoNumero(h.total)} km en total. Las semanas van de izquierda a derecha; los colores son el tipo de sesión.`,
    },
    {
      nombre: "Lo hecho",
      titulo: `${formatoKm(h.hechos, 0)} ya corridos`,
      texto:
        "Lo que llega de Strava o del reloj se enciende. Lo que falta queda tenue. Así se ve, de un vistazo, si va al día.",
    },
    {
      nombre: "Mal día",
      titulo: h.quitados > 0 ? `Hoy, ${h.quitados} km menos` : "Hoy, más suave",
      texto: `Durmió ${sueno} horas y su pulso en reposo subió a ${h.chequeo?.fcReposo ?? "—"}. El umbral de hoy pasa a trote suave${h.quitados > 0 ? " y los kilómetros sobrantes salen de la semana (el montón blanco)" : ""}. Lo fuerte vuelve cuando el cuerpo esté listo.`,
    },
    {
      nombre: "Forma",
      titulo: `${formatoDuracion(h.antes)} → ${formatoDuracion(h.despues)}`,
      texto:
        "Comparando ritmo y pulso de sus rodajes, Umbral nota que está más en forma que cuando armó el plan: las sesiones fuertes que vienen (las que laten) se hacen más rápidas.",
    },
  ];
  const c = capitulos[capitulo]!;

  return (
    <div className="relative">
      <div
        ref={caja}
        className="relative h-[46vh] min-h-[300px] w-full touch-pan-y select-none sm:h-[58vh] sm:max-h-[640px]"
        role="img"
        aria-label={`Animación: el plan de un maratón como ${formatoNumero(h.total)} puntos, uno por kilómetro. ${c.titulo}. ${c.texto}`}
      >
        <canvas
          ref={lienzo}
          className="absolute inset-0 size-full cursor-grab active:cursor-grabbing"
        />
        <span
          ref={etiquetaHoy}
          className="pointer-events-none absolute top-0 left-0 rounded-full bg-volt px-2.5 py-1 text-xs font-semibold text-volt-ink opacity-0 transition-opacity duration-500"
        >
          Hoy
        </span>
        <span
          ref={etiquetaCarrera}
          className="pointer-events-none absolute top-0 left-0 rounded-full border border-volt/60 bg-bg/70 px-2.5 py-1 text-xs font-semibold text-volt"
        >
          Maratón
        </span>
        <span
          ref={etiquetaMonton}
          className="pointer-events-none absolute top-0 left-0 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-bg opacity-0 transition-opacity duration-500"
        >
          −{h.quitados} km movidos
        </span>
      </div>

      <div className="relative z-10 mx-auto -mt-6 max-w-3xl px-4 sm:-mt-10">
        <div className="rounded-3xl border border-border-strong bg-surface/90 p-5 backdrop-blur-md sm:p-6">
          <div className="flex items-center gap-2">
            <div
              className="grid flex-1 grid-cols-4 gap-1 sm:flex sm:gap-1.5"
              role="tablist"
              aria-label="Capítulos"
            >
              {capitulos.map((x, i) => (
                <button
                  key={x.nombre}
                  type="button"
                  role="tab"
                  aria-selected={i === capitulo}
                  onClick={() => {
                    setCapitulo(i);
                    setPausa(true);
                  }}
                  className="relative min-h-10 shrink-0 overflow-hidden rounded-full border border-border-strong px-1 text-[0.8rem] font-medium whitespace-nowrap text-text-muted aria-selected:border-text aria-selected:bg-text aria-selected:text-bg sm:px-3.5 sm:text-sm"
                >
                  {x.nombre}
                  {i === capitulo && !pausa ? (
                    <span
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-volt"
                      style={{ transform: `scaleX(${progreso})`, transformOrigin: "left" }}
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setPausa((p) => !p)}
              className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border-strong text-text"
              aria-label={pausa ? "Seguir la animación" : "Pausar la animación"}
            >
              {pausa ? (
                <Play aria-hidden="true" className="size-4" />
              ) : (
                <Pause aria-hidden="true" className="size-4" />
              )}
            </button>
          </div>
          <p
            className="cifra mt-4 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl"
            aria-live="polite"
          >
            {c.titulo}
          </p>
          <p className="mt-2 min-h-[4.5em] leading-relaxed text-text-muted">{c.texto}</p>
          <p className="mt-3 text-xs text-text-subtle">
            Atleta de ejemplo con datos inventados; los cálculos son los mismos que se aplican a tu
            plan. Arrastra para girar.
          </p>
        </div>
      </div>
    </div>
  );
}
