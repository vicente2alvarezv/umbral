"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { crearPlan } from "@/lib/almacen";
import { useEnCliente } from "@/lib/cliente";
import { Cargando } from "./ConDatos";
import { diasEntre, fechaLarga, hoyLocal, nombreDia, sumarDias } from "@/lib/entreno/fechas";
import { formatoDuracion, formatoRitmo, leerTiempo } from "@/lib/entreno/formato";
import { MAX_SEMANAS, ritmoDeCarrera, vdotInicial } from "@/lib/entreno/plan";
import { DISTANCIAS, type DistanciaObjetivo, type Objetivo } from "@/lib/entreno/tipos";
import { predecirTiempo, ritmosDeVdot } from "@/lib/entreno/vdot";

const OPCIONES_DISTANCIA = Object.entries(DISTANCIAS) as [
  DistanciaObjetivo,
  (typeof DISTANCIAS)[DistanciaObjetivo],
][];

function Paso({ n, titulo, children }: { n: number; titulo: string; children: React.ReactNode }) {
  return (
    <fieldset className="tarjeta space-y-4 p-5 sm:p-6">
      <legend className="sr-only">{titulo}</legend>
      <p className="flex items-center gap-3 font-semibold" aria-hidden="true">
        <span className="cifra flex size-7 items-center justify-center rounded-full bg-surface-3 text-sm">
          {n}
        </span>
        {titulo}
      </p>
      {children}
    </fieldset>
  );
}

function Botones<T extends string | number>({
  opciones,
  valor,
  alCambiar,
  etiqueta,
}: {
  opciones: { v: T; txt: string; sub?: string }[];
  valor: T;
  alCambiar: (v: T) => void;
  etiqueta: string;
}) {
  return (
    <div role="group" aria-label={etiqueta} className="flex flex-wrap gap-2">
      {opciones.map((o) => (
        <button
          key={String(o.v)}
          type="button"
          aria-pressed={valor === o.v}
          onClick={() => alCambiar(o.v)}
          className="flex min-h-12 min-w-[4.5rem] flex-col items-center justify-center rounded-2xl border border-border-strong bg-surface-2 px-4 py-2 text-[0.95rem] font-medium transition-colors aria-pressed:border-volt aria-pressed:bg-volt aria-pressed:text-volt-ink"
        >
          {o.txt}
          {o.sub ? <span className="text-xs font-normal opacity-75">{o.sub}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Empezar() {
  // La fecha de hoy es la del navegador: el formulario se dibuja solo ahí.
  const enCliente = useEnCliente();
  return enCliente ? <Formulario /> : <Cargando />;
}

function Formulario() {
  const router = useRouter();
  const [hoy] = useState(() => hoyLocal());
  const [distancia, setDistancia] = useState<DistanciaObjetivo>("42k");
  const [fecha, setFecha] = useState(() => sumarDias(hoyLocal(), 7 * 18));
  const [nombreCarrera, setNombreCarrera] = useState("");
  const [tieneMarca, setTieneMarca] = useState(true);
  const [distMarca, setDistMarca] = useState<DistanciaObjetivo>("10k");
  const [tiempoMarca, setTiempoMarca] = useState("");
  const [ritmoComodo, setRitmoComodo] = useState("6:15");
  const [km, setKm] = useState("25");
  const [dias, setDias] = useState(4);
  const [diaLargo, setDiaLargo] = useState(6);
  const [nombre, setNombre] = useState("");
  const [edad, setEdad] = useState("");
  const [error, setError] = useState<string | null>(null);

  const segMarca = leerTiempo(tiempoMarca);
  const segRitmo = leerTiempo(ritmoComodo);
  const kmNum = Math.max(0, Math.min(250, Number(km) || 0));
  const objetivo: Objetivo = {
    distancia,
    fecha,
    nombreCarrera: nombreCarrera.trim() || undefined,
    marca:
      tieneMarca && segMarca
        ? { distanciaM: DISTANCIAS[distMarca].metros, tiempoS: segMarca }
        : undefined,
    ritmoComodo:
      !tieneMarca && segRitmo && segRitmo >= 180 && segRitmo <= 720 ? segRitmo : undefined,
    kmSemana: kmNum,
    diasPorSemana: dias,
    diaLargo,
  };
  const vdot = vdotInicial(objetivo);
  const ritmos = ritmosDeVdot(vdot);
  const semanas = Math.floor(diasEntre(hoy, fecha) / 7) + 1;
  const datosRitmo = Boolean(objetivo.marca || objetivo.ritmoComodo);

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    const d = diasEntre(hoy, fecha);
    if (d < 7) return setError("La carrera tiene que ser en al menos una semana más.");
    if (tieneMarca && !segMarca)
      return setError(
        "Escribe tu marca como minutos:segundos (48:30) u horas:minutos:segundos (1:45:00).",
      );
    if (!tieneMarca && !objetivo.ritmoComodo)
      return setError("Escribe tu ritmo cómodo como minutos:segundos por km (6:15).");
    crearPlan(objetivo, {
      nombre: nombre.trim().slice(0, 40) || undefined,
      edad: Number(edad) >= 12 && Number(edad) <= 95 ? Number(edad) : undefined,
    });
    router.push("/hoy");
  };

  return (
    <form onSubmit={enviar} className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
      <div className="space-y-4">
        <Paso n={1} titulo="¿Qué quieres correr?">
          <Botones
            etiqueta="Distancia"
            valor={distancia}
            alCambiar={setDistancia}
            opciones={OPCIONES_DISTANCIA.map(([v, d]) => ({
              v,
              txt: d.corto,
              sub: v === "21k" ? "Media" : v === "42k" ? "Maratón" : undefined,
            }))}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="fecha" className="mb-1.5 block text-sm text-text-muted">
                Fecha de la carrera
              </label>
              <input
                id="fecha"
                type="date"
                className="campo"
                min={sumarDias(hoy, 7)}
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                required
              />
              <p className="mt-1 text-xs text-text-subtle">
                {semanas > MAX_SEMANAS
                  ? `Faltan ${semanas} semanas: el plan parte ${MAX_SEMANAS} semanas antes.`
                  : `${semanas} semanas de plan.`}
              </p>
            </div>
            <div>
              <label htmlFor="nombre-carrera" className="mb-1.5 block text-sm text-text-muted">
                Nombre de la carrera (opcional)
              </label>
              <input
                id="nombre-carrera"
                className="campo"
                maxLength={60}
                placeholder="Maratón de Santiago"
                value={nombreCarrera}
                onChange={(e) => setNombreCarrera(e.target.value)}
              />
            </div>
          </div>
        </Paso>

        <Paso n={2} titulo="¿Cómo estás hoy?">
          <Botones
            etiqueta="Marca reciente"
            valor={tieneMarca ? 1 : 0}
            alCambiar={(v) => setTieneMarca(v === 1)}
            opciones={[
              { v: 1, txt: "Tengo una marca reciente" },
              { v: 0, txt: "No tengo marca" },
            ]}
          />
          {tieneMarca ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="dist-marca" className="mb-1.5 block text-sm text-text-muted">
                  Distancia
                </label>
                <select
                  id="dist-marca"
                  className="campo"
                  value={distMarca}
                  onChange={(e) => setDistMarca(e.target.value as DistanciaObjetivo)}
                >
                  {OPCIONES_DISTANCIA.map(([v, d]) => (
                    <option key={v} value={v}>
                      {d.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="tiempo-marca" className="mb-1.5 block text-sm text-text-muted">
                  Tu tiempo
                </label>
                <input
                  id="tiempo-marca"
                  className="campo cifra"
                  inputMode="numeric"
                  placeholder="48:30"
                  value={tiempoMarca}
                  onChange={(e) => setTiempoMarca(e.target.value)}
                />
                <p className="mt-1 text-xs text-text-subtle">
                  De los últimos 3 meses, ideal en carrera.
                </p>
              </div>
            </div>
          ) : (
            <div className="max-w-xs">
              <label htmlFor="ritmo-comodo" className="mb-1.5 block text-sm text-text-muted">
                ¿A qué ritmo trotas cómodo, conversando?
              </label>
              <input
                id="ritmo-comodo"
                className="campo cifra"
                inputMode="numeric"
                placeholder="6:15"
                value={ritmoComodo}
                onChange={(e) => setRitmoComodo(e.target.value)}
              />
              <p className="mt-1 text-xs text-text-subtle">
                Minutos por kilómetro. Con tus datos de Strava o Garmin, Umbral lo afina solo.
              </p>
            </div>
          )}
          <div className="max-w-xs">
            <label htmlFor="km" className="mb-1.5 block text-sm text-text-muted">
              ¿Cuántos km corres por semana hoy?
            </label>
            <input
              id="km"
              className="campo cifra"
              inputMode="numeric"
              type="number"
              min={0}
              max={250}
              value={km}
              onChange={(e) => setKm(e.target.value)}
            />
          </div>
        </Paso>

        <Paso n={3} titulo="¿Cuándo puedes entrenar?">
          <p className="text-sm text-text-muted">Días por semana</p>
          <Botones
            etiqueta="Días por semana"
            valor={dias}
            alCambiar={setDias}
            opciones={[3, 4, 5, 6].map((v) => ({ v, txt: String(v) }))}
          />
          <p className="text-sm text-text-muted">Día del fondo largo</p>
          <Botones
            etiqueta="Día del fondo largo"
            valor={diaLargo}
            alCambiar={setDiaLargo}
            opciones={[5, 6, 2, 3].map((v) => ({ v, txt: nombreDia(v, true) }))}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="nombre" className="mb-1.5 block text-sm text-text-muted">
                Tu nombre (opcional)
              </label>
              <input
                id="nombre"
                className="campo"
                maxLength={40}
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="edad" className="mb-1.5 block text-sm text-text-muted">
                Edad (opcional)
              </label>
              <input
                id="edad"
                className="campo cifra"
                inputMode="numeric"
                value={edad}
                onChange={(e) => setEdad(e.target.value)}
              />
              <p className="mt-1 text-xs text-text-subtle">Sirve para estimar tu pulso máximo.</p>
            </div>
          </div>
        </Paso>
      </div>

      <aside
        className="tarjeta space-y-4 p-5 sm:p-6 lg:sticky lg:top-[calc(var(--header-height)+1rem)]"
        aria-live="polite"
      >
        <p className="etiqueta">Tu plan</p>
        <p className="text-2xl font-semibold tracking-tight">
          {DISTANCIAS[distancia].nombre} el {fechaLarga(fecha)}
        </p>
        {datosRitmo ? (
          <>
            <p className="text-sm text-text-muted">
              Si llegaras hoy, tu forma predice{" "}
              <strong className="cifra text-text">
                {formatoDuracion(predecirTiempo(vdot, DISTANCIAS[distancia].metros))}
              </strong>{" "}
              ({formatoRitmo(ritmoDeCarrera(vdot, distancia))}). El plan busca mejorar eso.
            </p>
            <dl className="cifra grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-text-muted">Suave</dt>
                <dd className="font-semibold">
                  {formatoRitmo(ritmos.suave.min, false)}–{formatoRitmo(ritmos.suave.max, false)}
                </dd>
              </div>
              <div>
                <dt className="text-text-muted">Umbral</dt>
                <dd className="font-semibold">{formatoRitmo(ritmos.umbral)}</dd>
              </div>
            </dl>
          </>
        ) : (
          <p className="text-sm text-text-muted">
            Escribe tu marca o tu ritmo cómodo para ver tus ritmos.
          </p>
        )}
        {error ? (
          <p className="rounded-xl bg-alerta-soft px-3 py-2 text-sm text-text" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="boton boton-volt w-full">
          Crear mi plan
        </button>
        <p className="text-xs text-text-subtle">
          Se guarda solo en este navegador. Puedes cambiarlo cuando quieras.
        </p>
      </aside>
    </form>
  );
}
