"use client";

import { ArrowRight, Download, FileUp, RefreshCw, Trash2, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import {
  activarEjemplo,
  agregarActividades,
  borrarTodo,
  completarPerfil,
  exportarDatos,
  guardarPerfil,
  importarDatos,
  useEstado,
} from "@/lib/almacen";
import { fechaCorta } from "@/lib/entreno/fechas";
import { actividadSchema, type Perfil } from "@/lib/entreno/tipos";
import { importarArchivos } from "@/lib/importar";
import { AvisoEjemplo, Cargando } from "./ConDatos";

const MENSAJES_STRAVA: Record<string, string> = {
  ok: "Strava quedó conectado. Ya traemos tus actividades.",
  cancelado: "Cancelaste la conexión con Strava.",
  "sin-permiso":
    "Para analizar tus entrenamientos, Strava tiene que dar permiso para leer tus actividades. Vuelve a conectar y deja esa casilla marcada.",
  error: "No pudimos conectar con Strava. Intenta de nuevo en un rato.",
  "sin-configurar":
    "La conexión con Strava todavía se está habilitando en este sitio. Mientras tanto, sube los archivos de tu reloj.",
};

type EstadoStrava = { configurado: boolean; conectado: boolean; nombre: string | null };

function useStrava() {
  const [estado, setEstado] = useState<EstadoStrava | null>(null);
  useEffect(() => {
    let vivo = true;
    fetch("/api/strava/estado", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: EstadoStrava) => vivo && setEstado(d))
      .catch(() => vivo && setEstado({ configurado: false, conectado: false, nombre: null }));
    return () => {
      vivo = false;
    };
  }, []);
  return [estado, setEstado] as const;
}

const respuestaSchema = z.object({
  actividades: z.array(actividadSchema),
  atleta: z
    .object({ nombre: z.string().optional(), sexo: z.enum(["f", "m"]).optional() })
    .nullish(),
});

function TarjetaStrava({ ejemplo, ultima }: { ejemplo: boolean; ultima: string | null }) {
  const [estado, setEstado] = useStrava();
  const [trabajando, setTrabajando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    const p = new URLSearchParams(window.location.search).get("strava");
    return p ? (MENSAJES_STRAVA[p] ?? null) : null;
  });
  const yaSincronizo = useRef(false);
  const router = useRouter();

  /** Trae las actividades; devuelve true si funcionó. */
  const sincronizar = async (dias = 120): Promise<boolean> => {
    setTrabajando(true);
    try {
      const r = await fetch(`/api/strava/actividades?dias=${dias}`, { cache: "no-store" });
      if (r.status === 401) {
        setEstado((e) => (e ? { ...e, conectado: false } : e));
        setAviso("La conexión con Strava venció. Vuelve a conectar.");
        return false;
      }
      if (!r.ok) throw new Error();
      const d = respuestaSchema.parse(await r.json());
      const { agregadas, repetidas } = agregarActividades(d.actividades, true);
      if (d.atleta) completarPerfil(d.atleta);
      setAviso(
        `Listo: ${agregadas} actividades nuevas${repetidas ? ` y ${repetidas} que ya estaban` : ""}.`,
      );
      return true;
    } catch {
      setAviso("Strava no respondió. Intenta de nuevo en un momento.");
      return false;
    } finally {
      setTrabajando(false);
    }
  };

  useEffect(() => {
    // Recién conectado: trae los últimos 4 meses de una vez.
    if (
      estado?.conectado &&
      !yaSincronizo.current &&
      new URLSearchParams(window.location.search).get("strava") === "ok"
    ) {
      yaSincronizo.current = true;
      window.history.replaceState(null, "", "/conectar");
      // Recién conectado, lo primero es el análisis de la persona.
      void sincronizar(120).then((ok) => ok && router.push("/perfil"));
    }
  }, [estado?.conectado]); // eslint-disable-line react-hooks/exhaustive-deps

  const desconectar = async () => {
    await fetch("/api/strava/desconectar", { method: "POST" });
    setEstado((e) => (e ? { ...e, conectado: false, nombre: null } : e));
    setAviso("Strava quedó desconectado. Tus actividades ya traídas siguen en este navegador.");
  };

  return (
    <section aria-labelledby="t-strava" className="tarjeta p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span
          className="flex size-10 items-center justify-center rounded-xl bg-[#fc5200]"
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" className="size-5 fill-white">
            <path d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.598h4.172L10.463 0l-7 13.828h4.169" />
          </svg>
        </span>
        <div>
          <h2 id="t-strava" className="font-semibold">
            Strava
          </h2>
          <p className="text-sm text-text-muted">
            {estado?.conectado
              ? `Conectado${estado.nombre ? ` como ${estado.nombre}` : ""}${ultima ? ` · traído ${fechaCorta(ultima.slice(0, 10))}` : ""}`
              : "Trae trote, bici y natación con pulso, ritmo y desnivel."}
          </p>
        </div>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-text-muted">
        Si usas Garmin, Coros o Apple Watch y tu reloj ya sube a Strava, esta es la forma más
        simple: conectas una vez y cada entrenamiento nuevo llega solo. Umbral solo lee; no publica
        nada.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        {ejemplo ? (
          <p className="text-sm text-text-subtle">Sal del ejemplo para conectar tu cuenta.</p>
        ) : estado == null ? (
          <p className="text-sm text-text-subtle">Revisando…</p>
        ) : estado.conectado ? (
          <>
            <button
              type="button"
              className="boton boton-volt"
              disabled={trabajando}
              onClick={() => sincronizar(45)}
            >
              <RefreshCw
                aria-hidden="true"
                className={`size-4 ${trabajando ? "animate-spin" : ""}`}
              />
              {trabajando ? "Trayendo…" : "Traer lo nuevo"}
            </button>
            <Link href="/perfil" className="boton boton-borde">
              Ver mi análisis
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <button type="button" className="boton boton-borde" onClick={desconectar}>
              Desconectar
            </button>
          </>
        ) : estado.configurado ? (
          <a
            href="/api/strava/conectar"
            className="boton bg-[#fc5200] text-white hover:bg-[#e04a00]"
          >
            Conectar con Strava
          </a>
        ) : (
          <p className="rounded-xl bg-surface-2 px-3 py-2 text-sm text-text-muted">
            La conexión directa con Strava se está habilitando. Mientras, sube los archivos de tu
            reloj aquí abajo.
          </p>
        )}
      </div>
      {aviso ? (
        <p className="mt-4 text-sm text-text" role="status">
          {aviso}
        </p>
      ) : null}
    </section>
  );
}

function TarjetaArchivos({ ejemplo }: { ejemplo: boolean }) {
  const [aviso, setAviso] = useState<string | null>(null);
  const [trabajando, setTrabajando] = useState(false);
  const [encima, setEncima] = useState(false);

  const procesar = async (lista: FileList | null) => {
    if (!lista?.length) return;
    if (ejemplo) {
      setAviso("Sal del ejemplo para subir tus archivos.");
      return;
    }
    setTrabajando(true);
    const { actividades, errores } = await importarArchivos(Array.from(lista));
    const { agregadas, repetidas } = agregarActividades(actividades);
    setTrabajando(false);
    setAviso(
      [
        `${agregadas} actividades nuevas${repetidas ? `, ${repetidas} ya estaban` : ""}.`,
        ...errores.slice(0, 3),
      ].join(" "),
    );
  };

  return (
    <section aria-labelledby="t-archivos" className="tarjeta p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span
          className="flex size-10 items-center justify-center rounded-xl bg-surface-3"
          aria-hidden="true"
        >
          <FileUp className="size-5 text-volt" />
        </span>
        <div>
          <h2 id="t-archivos" className="font-semibold">
            Garmin y otros relojes (archivos)
          </h2>
          <p className="text-sm text-text-muted">
            .fit, .gpx, .tcx o el .zip que descarga Garmin Connect
          </p>
        </div>
      </div>
      <label
        htmlFor="archivos"
        onDragOver={(e) => {
          e.preventDefault();
          setEncima(true);
        }}
        onDragLeave={() => setEncima(false)}
        onDrop={(e) => {
          e.preventDefault();
          setEncima(false);
          void procesar(e.dataTransfer.files);
        }}
        className={`mt-5 flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 text-center transition-colors ${encima ? "border-volt bg-volt-soft" : "border-border-strong hover:bg-surface-2"}`}
      >
        <Upload aria-hidden="true" className="size-6 text-text-muted" />
        <span className="font-semibold">
          {trabajando ? "Leyendo archivos…" : "Elegir archivos"}
        </span>
        <span className="text-sm text-text-subtle">
          o arrástralos aquí. Se leen en tu equipo: no se suben a ningún servidor.
        </span>
        <input
          id="archivos"
          type="file"
          multiple
          accept=".fit,.gpx,.tcx,.zip"
          className="sr-only"
          onChange={(e) => {
            void procesar(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      {aviso ? (
        <p className="mt-3 text-sm" role="status">
          {aviso}
        </p>
      ) : null}
      <details className="mt-4 text-sm text-text-muted">
        <summary className="min-h-11 cursor-pointer content-center font-medium text-text">
          ¿Cómo saco los archivos de Garmin?
        </summary>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5">
          <li>Entra a connect.garmin.com desde el computador y abre una actividad.</li>
          <li>
            Toca el ícono de engranaje (arriba a la derecha) y elige “Exportar original”: baja un
            .zip.
          </li>
          <li>Súbelo aquí tal cual. Puedes elegir varios a la vez.</li>
        </ol>
        <p className="mt-2">
          Para traer muchas de una vez, conecta tu Garmin a Strava (en la app Garmin Connect:
          Configuración → Aplicaciones de terceros) y conecta Strava arriba.
        </p>
      </details>
      <p className="mt-3 rounded-xl bg-surface-2 px-3 py-2 text-sm text-text-muted">
        ¿Botón directo con Garmin? Garmin tiene pausadas las solicitudes nuevas para conectarse a su
        sistema. Apenas las reabra, Umbral postula; mientras, Strava o los archivos traen lo mismo.
      </p>
    </section>
  );
}

function TarjetaPerfil({ perfil, ejemplo }: { perfil: Perfil; ejemplo: boolean }) {
  const [p, setP] = useState(() => ({
    nombre: perfil.nombre ?? "",
    edad: perfil.edad?.toString() ?? "",
    fcMax: perfil.fcMax?.toString() ?? "",
    fcReposo: perfil.fcReposo?.toString() ?? "",
    fcUmbral: perfil.fcUmbral?.toString() ?? "",
    sexo: perfil.sexo ?? "",
  }));
  const [aviso, setAviso] = useState<string | null>(null);
  const n = (x: string, min: number, max: number) => {
    const v = Number(x);
    return x && Number.isFinite(v) && v >= min && v <= max ? Math.round(v) : undefined;
  };
  const campo = (id: keyof typeof p, etiqueta: string, ayuda?: string) => (
    <div>
      <label htmlFor={`p-${id}`} className="mb-1.5 block text-sm text-text-muted">
        {etiqueta}
      </label>
      <input
        id={`p-${id}`}
        className="campo cifra"
        inputMode={id === "nombre" ? "text" : "numeric"}
        value={p[id]}
        onChange={(e) => setP({ ...p, [id]: e.target.value })}
      />
      {ayuda ? <p className="mt-1 text-xs text-text-subtle">{ayuda}</p> : null}
    </div>
  );
  return (
    <section aria-labelledby="t-perfil" className="tarjeta p-5 sm:p-6">
      <h2 id="t-perfil" className="font-semibold">
        Tu perfil
      </h2>
      <p className="mt-1 text-sm text-text-muted">
        Con tu pulso máximo y en reposo, las zonas y la carga son tuyas y no un promedio. Si no los
        sabes, Umbral los estima con tus actividades.
      </p>
      <form
        className="mt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (ejemplo) return setAviso("En el ejemplo no se guarda nada.");
          guardarPerfil({
            nombre: p.nombre.trim().slice(0, 40) || undefined,
            edad: n(p.edad, 12, 95),
            fcMax: n(p.fcMax, 120, 230),
            fcReposo: n(p.fcReposo, 25, 110),
            fcUmbral: n(p.fcUmbral, 100, 220),
            sexo: p.sexo === "f" || p.sexo === "m" || p.sexo === "x" ? p.sexo : undefined,
          });
          setAviso("Perfil guardado.");
        }}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {campo("nombre", "Nombre")}
          {campo("edad", "Edad")}
          {campo("fcMax", "Pulso máximo", "El más alto que has visto")}
          {campo("fcReposo", "Pulso en reposo", "Al despertar")}
          {campo("fcUmbral", "Pulso de umbral", "Opcional")}
          <div>
            <label htmlFor="p-sexo" className="mb-1.5 block text-sm text-text-muted">
              Sexo
            </label>
            <select
              id="p-sexo"
              className="campo"
              value={p.sexo}
              onChange={(e) => setP({ ...p, sexo: e.target.value as typeof p.sexo })}
            >
              <option value="">Prefiero no decir</option>
              <option value="f">Femenino</option>
              <option value="m">Masculino</option>
              <option value="x">Otro</option>
            </select>
            <p className="mt-1 text-xs text-text-subtle">Ajusta la fórmula de carga</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button type="submit" className="boton boton-volt">
            Guardar perfil
          </button>
          {aviso ? (
            <p className="text-sm text-text-muted" role="status">
              {aviso}
            </p>
          ) : null}
        </div>
      </form>
    </section>
  );
}

function TarjetaDatos({ ejemplo }: { ejemplo: boolean }) {
  const [aviso, setAviso] = useState<string | null>(null);
  return (
    <section aria-labelledby="t-datos" className="tarjeta p-5 sm:p-6">
      <h2 id="t-datos" className="font-semibold">
        Tus datos
      </h2>
      <p className="mt-1 text-sm text-text-muted">
        Todo vive en este navegador: no hay cuentas ni base de datos con tu salud. Por lo mismo, si
        cambias de teléfono, exporta y vuelve a importar el archivo.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          className="boton boton-borde"
          disabled={ejemplo}
          onClick={() => {
            const blob = new Blob([exportarDatos()], { type: "application/json" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `umbral-${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            URL.revokeObjectURL(a.href);
          }}
        >
          <Download aria-hidden="true" className="size-4" /> Exportar
        </button>
        <label className="boton boton-borde">
          <Upload aria-hidden="true" className="size-4" /> Importar
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              activarEjemplo(false);
              setAviso(
                importarDatos(await f.text())
                  ? "Datos importados."
                  : "Ese archivo no es una copia de Umbral.",
              );
              e.target.value = "";
            }}
          />
        </label>
        <button
          type="button"
          className="boton boton-borde text-alerta"
          disabled={ejemplo}
          onClick={() => {
            if (
              confirm(
                "¿Borrar tu plan, actividades y registros de este navegador? No se puede deshacer (Strava no se toca).",
              )
            ) {
              borrarTodo();
              setAviso("Se borró todo.");
            }
          }}
        >
          <Trash2 aria-hidden="true" className="size-4" /> Borrar todo
        </button>
      </div>
      {aviso ? (
        <p className="mt-3 text-sm" role="status">
          {aviso}
        </p>
      ) : null}
    </section>
  );
}

export function Conectar() {
  const estado = useEstado();
  if (!estado) return <Cargando />;
  const ejemplo = estado.modo === "ejemplo";
  return (
    <div className="space-y-6">
      {ejemplo ? <AvisoEjemplo /> : null}
      <header className="space-y-2">
        <p className="etiqueta">Conectar</p>
        <h1 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
          Tus datos, tu entrenador
        </h1>
        <p className="max-w-2xl text-text-muted">
          Mientras más datos tenga Umbral, mejor ajusta tu plan: cada carrera con pulso, y cada
          mañana tu pulso en reposo y tu sueño.
          {estado.modo === "vacio" ? (
            <>
              {" "}
              <Link href="/empezar" className="font-semibold text-volt hover:underline">
                Primero crea tu plan.
              </Link>
            </>
          ) : null}
        </p>
      </header>
      <div className="grid gap-6 lg:grid-cols-2">
        <TarjetaStrava ejemplo={ejemplo} ultima={estado.stravaSincronizado} />
        <TarjetaArchivos ejemplo={ejemplo} />
      </div>
      <TarjetaPerfil key={JSON.stringify(estado.perfil)} perfil={estado.perfil} ejemplo={ejemplo} />
      <TarjetaDatos ejemplo={ejemplo} />
    </div>
  );
}
