import { estimarVdot } from "./ajustes";
import { cargaDe, razonCarga, serieDeCarga, type DiaCarga } from "./carga";
import { diaDeIso, diasEntre, fechaCorta, lunesDe, sumarDias, type Dia } from "./fechas";
import { formatoKm, formatoMinutos, formatoNumero, formatoRitmo } from "./formato";
import type { Actividad, Chequeo, Deporte, Perfil } from "./tipos";
import { predecirTiempo, ritmosDeVdot, vdotDeCarrera } from "./vdot";
import { mediana, pulsoBase, zonaDe, zonasDePulso, type PulsoBase, type Zona } from "./zonas";

// "Mi perfil": lo que dicen las actividades de una persona apenas se conecta, sin plan ni
// objetivo. Todo sale de sus datos; lo estimado se dice como estimado.

export type GrupoDeporte = "natacion" | "carrera" | "bici" | "otros";
export const GRUPOS: { id: GrupoDeporte; nombre: string }[] = [
  { id: "natacion", nombre: "Natación" },
  { id: "carrera", nombre: "Trote" },
  { id: "bici", nombre: "Bici" },
  { id: "otros", nombre: "Fuerza y otros" },
];
const grupoDe = (d: Deporte): GrupoDeporte =>
  d === "natacion" || d === "carrera" || d === "bici" ? d : "otros";

export type SemanaHoras = { lunes: Dia; horas: Record<GrupoDeporte, number> };

export type Competencia = {
  dia: Dia;
  nombre: string;
  nado: Actividad;
  bici: Actividad;
  trote: Actividad;
  /** Desde la largada del nado hasta el final del trote (incluye transiciones). */
  totalS: number;
};

export type Hallazgo = { titulo: string; texto: string; tono: "bien" | "ojo" | "info" };

export type PerfilAtleta = {
  pulso: PulsoBase;
  zonas: Zona[];
  tipo: string;
  desde: Dia;
  nActividades: number;
  semanas: SemanaHoras[];
  /** Promedio por semana de los últimos 28 días. */
  mes: { horas: number; sesiones: number; horasPor: Record<GrupoDeporte, number> };
  serie: DiaCarga[];
  hoy: DiaCarga | undefined;
  razon: number | null;
  vdot: { valor: number; fuente: string } | null;
  predicciones: { nombre: string; tiempoS: number }[];
  /** Reparto del tiempo con pulso del último mes según la zona media de cada sesión. */
  intensidad: { suave: number; media: number; fuerte: number; horas: number } | null;
  competencias: Competencia[];
  hallazgos: Hallazgo[];
};

const fin = (a: Actividad) => Date.parse(a.inicio) + a.duracionS * 1000;
const horas = (s: number) => s / 3600;
const ceroGrupos = (): Record<GrupoDeporte, number> => ({
  natacion: 0,
  carrera: 0,
  bici: 0,
  otros: 0,
});

/** Triatlones: nado, bici y trote encadenados el mismo día (hasta 30 min entre uno y otro). */
export function competenciasDe(actividades: Actividad[]): Competencia[] {
  const porDia = new Map<Dia, Actividad[]>();
  for (const a of actividades) {
    const d = diaDeIso(a.inicio);
    porDia.set(d, [...(porDia.get(d) ?? []), a]);
  }
  const out: Competencia[] = [];
  for (const [dia, lista] of porDia) {
    const orden = [...lista].sort((x, y) => x.inicio.localeCompare(y.inicio));
    const nado = orden.find((a) => a.deporte === "natacion");
    if (!nado) continue;
    const siguiente = (prev: Actividad, dep: Deporte) =>
      orden.find(
        (a) =>
          a.deporte === dep &&
          Date.parse(a.inicio) >= fin(prev) - 60_000 &&
          Date.parse(a.inicio) - fin(prev) <= 30 * 60_000,
      );
    const bici = siguiente(nado, "bici");
    const trote = bici ? siguiente(bici, "carrera") : undefined;
    if (!bici || !trote) continue;
    const kmB = bici.distanciaM / 1000;
    const kmT = trote.distanciaM / 1000;
    const nombre =
      kmB >= 150 && kmT >= 35
        ? "Ironman"
        : kmB >= 70 && kmT >= 17
          ? "Medio Ironman (70.3)"
          : kmB >= 30 && kmT >= 8
            ? "Triatlón olímpico"
            : "Triatlón sprint";
    out.push({
      dia,
      nombre,
      nado,
      bici,
      trote,
      totalS: (fin(trote) - Date.parse(nado.inicio)) / 1000,
    });
  }
  return out.sort((a, b) => b.dia.localeCompare(a.dia));
}

/** Nivel corriendo: la mejor carrera continua (12 min o más) de los últimos 3 meses. */
function nivelCorriendo(
  actividades: Actividad[],
  pulso: PulsoBase,
  hoy: Dia,
  enCompetencia: Set<string>,
): { valor: number; fuente: string } | null {
  let mejor: { valor: number; a: Actividad } | null = null;
  for (const a of actividades) {
    if (a.deporte !== "carrera" || a.distanciaM < 3000 || a.duracionS < 720) continue;
    if (enCompetencia.has(a.id)) continue; // después de nadar y pedalear no mide tu nivel
    const d = diasEntre(diaDeIso(a.inicio), hoy);
    if (d < 0 || d > 90) continue;
    const v = vdotDeCarrera(a.distanciaM, a.duracionS);
    if (v > 20 && v < 85 && (!mejor || v > mejor.valor)) mejor = { valor: v, a };
  }
  if (mejor)
    return {
      valor: Math.round(mejor.valor * 10) / 10,
      fuente: `tu mejor carrera continua de los últimos 3 meses: ${formatoKm(mejor.a.distanciaM / 1000)} a ${formatoRitmo(mejor.a.duracionS / (mejor.a.distanciaM / 1000))} el ${fechaCorta(diaDeIso(mejor.a.inicio))}`,
    };
  const porPulso = estimarVdot(actividades, pulso, hoy);
  return porPulso ? { valor: porPulso, fuente: "el ritmo y el pulso de tus trotes" } : null;
}

const DISTANCIAS_PRED = [
  { nombre: "5K", m: 5000 },
  { nombre: "10K", m: 10000 },
  { nombre: "Media maratón", m: 21097.5 },
  { nombre: "Maratón", m: 42195 },
];

function tipoDeAtleta(
  mes: Record<GrupoDeporte, number>,
  sesiones: Record<Deporte, number>,
  sexo?: Perfil["sexo"],
): string {
  const f = sexo === "f";
  if (sesiones.natacion >= 0.75 && sesiones.bici >= 0.75 && sesiones.carrera >= 0.75)
    return "triatleta";
  const principal = (["carrera", "bici", "natacion"] as const).reduce((m, d) =>
    mes[d] > mes[m] ? d : m,
  );
  if (mes[principal] === 0) return "deportista";
  return principal === "carrera"
    ? f
      ? "corredora"
      : "corredor"
    : principal === "bici"
      ? "ciclista"
      : f
        ? "nadadora"
        : "nadador";
}

export function perfilAtleta(
  actividades: Actividad[],
  perfil: Perfil,
  chequeos: Chequeo[],
  hoy: Dia,
): PerfilAtleta | null {
  const lista = actividades.filter((a) => diasEntre(diaDeIso(a.inicio), hoy) >= 0);
  if (!lista.length) return null;
  const pulso = pulsoBase(perfil, lista, chequeos);
  const zonas = zonasDePulso(pulso);
  const competencias = competenciasDe(lista);
  const enCompetencia = new Set(competencias.flatMap((c) => [c.nado.id, c.bici.id, c.trote.id]));
  const vdot = nivelCorriendo(lista, pulso, hoy, enCompetencia);
  const velUmbral = 1000 / ritmosDeVdot(vdot?.valor ?? 40).umbral;

  // Horas por semana y deporte (12 semanas, de lunes a domingo).
  const lunesHoy = lunesDe(hoy);
  const semanas: SemanaHoras[] = Array.from({ length: 12 }, (_, i) => ({
    lunes: sumarDias(lunesHoy, -7 * (11 - i)),
    horas: ceroGrupos(),
  }));
  const ultimos28 = lista.filter((a) => diasEntre(diaDeIso(a.inicio), hoy) < 28);
  const horasPor = ceroGrupos();
  const sesionesPor: Record<Deporte, number> = {
    carrera: 0,
    bici: 0,
    natacion: 0,
    fuerza: 0,
    otro: 0,
  };
  for (const a of lista) {
    const s = semanas.find((x) => x.lunes === lunesDe(diaDeIso(a.inicio)));
    if (s) s.horas[grupoDe(a.deporte)] += horas(a.duracionS);
  }
  for (const a of ultimos28) {
    horasPor[grupoDe(a.deporte)] += horas(a.duracionS) / 4;
    sesionesPor[a.deporte] += 1 / 4;
  }
  const mes = {
    horas: Object.values(horasPor).reduce((t, x) => t + x, 0),
    sesiones: ultimos28.length / 4,
    horasPor,
  };

  // Estado físico y fatiga con todos los deportes (el corazón no distingue).
  const cargas = lista.map((a) => ({
    dia: diaDeIso(a.inicio),
    carga: cargaDe(a, pulso, velUmbral, perfil.sexo).puntos,
  }));
  const serie = serieDeCarga(cargas, hoy, 120);
  const hoyCarga = serie.at(-1);
  const razon = razonCarga(hoyCarga);

  // Intensidad: cada sesión con pulso suma su tiempo a la zona de su pulso medio.
  let suave = 0;
  let media = 0;
  let fuerte = 0;
  for (const a of ultimos28) {
    if (!a.fcMedia || a.deporte === "fuerza" || a.deporte === "otro") continue;
    const z = zonaDe(a.fcMedia, zonas);
    if (z <= 2) suave += a.duracionS;
    else if (z === 3) media += a.duracionS;
    else fuerte += a.duracionS;
  }
  const totalInt = suave + media + fuerte;
  const intensidad =
    totalInt >= 3 * 3600
      ? {
          suave: suave / totalInt,
          media: media / totalInt,
          fuerte: fuerte / totalInt,
          horas: horas(totalInt),
        }
      : null;

  const desde = diaDeIso(lista.reduce((m, a) => (a.inicio < m ? a.inicio : m), lista[0]!.inicio));
  const tipo = tipoDeAtleta(horasPor, sesionesPor, perfil.sexo);
  const predicciones = vdot
    ? DISTANCIAS_PRED.map((d) => ({ nombre: d.nombre, tiempoS: predecirTiempo(vdot.valor, d.m) }))
    : [];

  const base: Omit<PerfilAtleta, "hallazgos"> = {
    pulso,
    zonas,
    tipo,
    desde,
    nActividades: lista.length,
    semanas,
    mes,
    serie,
    hoy: hoyCarga,
    razon,
    vdot,
    predicciones,
    intensidad,
    competencias,
  };
  return { ...base, hallazgos: hallazgosDe(base, lista, hoy, perfil.sexo) };
}

function horasTxt(h: number): string {
  if (h < 1) return `${Math.round(h * 60)} min`;
  return `${formatoNumero(h, h < 10 ? 1 : 0)} h`;
}

function hallazgosDe(
  p: Omit<PerfilAtleta, "hallazgos">,
  lista: Actividad[],
  hoy: Dia,
  sexo?: Perfil["sexo"],
): Hallazgo[] {
  const out: Hallazgo[] = [];
  const h = p.mes.horasPor;

  // 1. Cómo entrena.
  const partes = GRUPOS.filter((g) => h[g.id] >= 0.1)
    .sort((a, b) => h[b.id] - h[a.id])
    .map((g) => `${g.nombre.toLowerCase()} ${horasTxt(h[g.id])}`);
  out.push({
    titulo: `Entrenas como ${p.tipo}`,
    texto: `En el último mes: ${horasTxt(p.mes.horas)} y ${formatoNumero(p.mes.sesiones, 1)} sesiones por semana (${partes.join(", ")}).`,
    tono: "info",
  });

  // 2. La última competencia.
  const c = p.competencias[0];
  const diasDesde = c ? diasEntre(c.dia, hoy) : Infinity;
  if (c && diasDesde <= 90) {
    out.push({
      titulo: `${c.nombre} el ${fechaCorta(c.dia)}`,
      texto: `Nado ${formatoKm(c.nado.distanciaM / 1000)} en ${formatoMinutos(c.nado.duracionS)}, bici ${formatoKm(c.bici.distanciaM / 1000, 0)} en ${formatoMinutos(c.bici.duracionS)} (${formatoNumero((c.bici.distanciaM / c.bici.duracionS) * 3.6, 1)} km/h) y trote ${formatoKm(c.trote.distanciaM / 1000)} a ${formatoRitmo(c.trote.duracionS / (c.trote.distanciaM / 1000))}. En total, cerca de ${formatoMinutos(c.totalS)} con transiciones.`,
      tono: "bien",
    });
  }

  // 3. Carga: cómo viene la última semana frente a lo que vienes construyendo.
  if (p.razon != null && p.hoy) {
    const pct = Math.round(p.razon * 100);
    if (c && diasDesde <= 21 && p.razon < 1)
      out.push({
        titulo: "Estás saliendo de la carrera",
        texto: `Tu última semana cargó el ${pct} % de lo habitual. Después de una competencia larga, 2 a 3 semanas más tranquilas ayudan a absorberla; se nota en el pulso en reposo al despertar.`,
        tono: "bien",
      });
    else if (p.razon > 1.3)
      out.push({
        titulo: "Subiste la carga rápido",
        texto: `Tu última semana cargó el ${pct} % de lo habitual. Por sobre 130 % sube el riesgo de lesión: conviene que los próximos días sean suaves.`,
        tono: "ojo",
      });
    else if (p.razon < 0.8)
      out.push({
        titulo: "Semana liviana",
        texto: `Tu última semana cargó el ${pct} % de lo habitual. Bien si es una semana de descanso; si no, tu estado físico empieza a bajar.`,
        tono: "info",
      });
    else
      out.push({
        titulo: "Carga pareja",
        texto: `Tu última semana cargó el ${pct} % de lo habitual: dentro del rango seguro (80 a 130 %).`,
        tono: "bien",
      });
  }

  // 4. Intensidad: la mayoría del tiempo debería ser suave.
  if (p.intensidad) {
    const s = Math.round(p.intensidad.suave * 100);
    const m = Math.round(p.intensidad.media * 100);
    const f = Math.round(p.intensidad.fuerte * 100);
    if (p.intensidad.media >= 0.35)
      out.push({
        titulo: "Mucho tiempo en la zona media",
        texto: `De tus horas con pulso del último mes, ${s} % fueron suaves, ${m} % moderadas y ${f} % fuertes. Los deportistas de fondo suelen rendir más con cerca de 80 % suave: hacer lo suave más suave deja piernas para lo fuerte.`,
        tono: "ojo",
      });
    else
      out.push({
        titulo: s >= 70 ? "Buen reparto de intensidad" : "Reparto de intensidad",
        texto: `De tus horas con pulso del último mes, ${s} % fueron suaves, ${m} % moderadas y ${f} % fuertes${s >= 70 ? ": cerca del 80/20 que recomienda la evidencia." : "."}`,
        tono: s >= 70 ? "bien" : "info",
      });
  }

  // 5. Nivel corriendo.
  if (p.vdot && p.predicciones.length) {
    const diez = p.predicciones.find((x) => x.nombre === "10K")!;
    const media21 = p.predicciones.find((x) => x.nombre === "Media maratón")!;
    out.push({
      titulo: "Tu nivel corriendo",
      texto: `Con ${p.vdot.fuente}, hoy podrías correr 10K en cerca de ${formatoMinutos(diez.tiempoS)} y una media maratón en ${formatoMinutos(media21.tiempoS)}. Si esa no fue a fondo, eres ${sexo === "f" ? "más rápida" : "más rápido"} que eso.`,
      tono: "info",
    });
  }

  // 6. Fuerza.
  const fuerza = lista.filter(
    (a) => a.deporte === "fuerza" && diasEntre(diaDeIso(a.inicio), hoy) < 28,
  ).length;
  if (fuerza >= 6)
    out.push({
      titulo: `Fuerza ${formatoNumero(fuerza / 4, 1)} veces por semana`,
      texto:
        "Casi no suma cansancio al corazón y protege tendones y músculos: una de las mejores formas de evitar lesiones.",
      tono: "bien",
    });

  // 7. Descanso.
  const diasConAlgo = new Set(
    lista.filter((a) => diasEntre(diaDeIso(a.inicio), hoy) < 28).map((a) => diaDeIso(a.inicio)),
  );
  const libres = 28 - diasConAlgo.size;
  if (libres <= 2)
    out.push({
      titulo: "Casi sin días libres",
      texto: `En las últimas 4 semanas tuviste ${libres === 0 ? "cero días" : libres === 1 ? "un día" : "dos días"} sin entrenar. Un día completo de descanso por semana suele mejorar cómo rindes el resto.`,
      tono: "ojo",
    });

  // 8. Lo estimado.
  if (p.pulso.estimado.length)
    out.push({
      titulo: "Para afinar el análisis",
      texto: `Estimé ${p.pulso.estimado.join("; ")}. Si sabes tus valores, ponlos en tu perfil y todo se recalcula.`,
      tono: "info",
    });
  return out;
}

// --- Cada actividad ---

export type Comentario = { etiqueta: string; texto: string };

const NOMBRE_ZONA = ["muy suave", "suave", "moderado", "fuerte", "muy fuerte"];

/**
 * Una o dos frases sobre una actividad: qué tan dura fue y cómo se compara con lo normal de la
 * persona en ese deporte (las 6 semanas anteriores).
 */
export function comentarActividad(
  a: Actividad,
  todas: Actividad[],
  p: Pick<PerfilAtleta, "pulso" | "zonas" | "competencias" | "vdot">,
  sexo?: Perfil["sexo"],
): Comentario {
  const comp = p.competencias.find((c) => [c.nado.id, c.bici.id, c.trote.id].includes(a.id));
  const z = a.fcMedia ? zonaDe(a.fcMedia, p.zonas) : null;
  const etiqueta = comp
    ? "Competencia"
    : a.deporte === "fuerza"
      ? "Fuerza"
      : z
        ? NOMBRE_ZONA[z - 1]!.replace(/^./, (x) => x.toUpperCase())
        : "Sin pulso";
  if (a.deporte === "fuerza")
    return {
      etiqueta,
      texto: `${formatoMinutos(a.duracionS)} de fuerza: casi no carga el corazón y protege tendones y músculos.`,
    };

  const frases: string[] = [];
  if (comp) {
    const tramo =
      a.id === comp.nado.id ? "el nado" : a.id === comp.bici.id ? "la bici" : "el trote";
    frases.push(`Fue ${tramo} de tu ${comp.nombre} del ${fechaCorta(comp.dia)}.`);
  }

  const dia = diaDeIso(a.inicio);
  const antes = todas.filter(
    (b) =>
      b.deporte === a.deporte &&
      b.id !== a.id &&
      diasEntre(diaDeIso(b.inicio), dia) > 0 &&
      diasEntre(diaDeIso(b.inicio), dia) <= 42,
  );
  const velUmbral = 1000 / ritmosDeVdot(p.vdot?.valor ?? 40).umbral;
  const carga = cargaDe(a, p.pulso, velUmbral, sexo).puntos;

  if (z && !comp)
    frases.push(
      z <= 2
        ? `Pulso medio ${a.fcMedia} (zona ${z}): esfuerzo suave, el que construye base.`
        : z === 3
          ? `Pulso medio ${a.fcMedia} (zona 3): moderado, ni suave ni fuerte.`
          : `Pulso medio ${a.fcMedia} (zona ${z}): sesión exigente.`,
    );

  // ¿La más larga en semanas?
  if (antes.length >= 3 && a.duracionS > Math.max(...antes.map((b) => b.duracionS)) * 1.02)
    frases.push(
      `Tu ${a.deporte === "natacion" ? "nado" : a.deporte === "bici" ? "salida en bici" : "trote"} más largo en 6 semanas.`,
    );

  // Eficiencia: velocidad por latido frente a lo normal en el mismo deporte.
  if (a.fcMedia && a.distanciaM > 0 && !comp && (a.deporte === "carrera" || a.deporte === "bici")) {
    const ef = (x: Actividad) => x.distanciaM / x.duracionS / x.fcMedia!;
    const previas = antes.filter((b) => b.fcMedia && b.distanciaM > 0).map(ef);
    if (previas.length >= 4) {
      const dif = (ef(a) / mediana(previas) - 1) * 100;
      if (dif >= 4)
        frases.push(
          `Fuiste ${formatoNumero(dif)} % ${sexo === "f" ? "más rápida" : "más rápido"} de lo normal para ese pulso: buena señal.`,
        );
      else if (dif <= -6)
        frases.push(
          `Fuiste ${formatoNumero(-dif)} % ${sexo === "f" ? "más lenta" : "más lento"} de lo normal para ese pulso: calor, subidas o cansancio.`,
        );
    }
  }

  // Ritmo y velocidad, comparados con lo normal.
  if (a.deporte === "natacion" && a.distanciaM > 0) {
    const ritmo100 = a.duracionS / (a.distanciaM / 100);
    const previas = antes
      .filter((b) => b.distanciaM > 0)
      .map((b) => b.duracionS / (b.distanciaM / 100));
    const nota =
      previas.length >= 3
        ? ritmo100 < mediana(previas) * 0.97
          ? ", más rápido que tu normal"
          : ritmo100 > mediana(previas) * 1.03
            ? ", más lento que tu normal"
            : ", tu ritmo de siempre"
        : "";
    frases.push(`${formatoRitmo(ritmo100).replace("/km", "")} cada 100 m${nota}.`);
  }

  if (carga >= 150 && !comp)
    frases.push(`Carga alta (${formatoNumero(carga)} puntos): pide uno o dos días suaves después.`);
  if (!a.fcMedia && !comp && a.deporte !== "natacion")
    frases.push("Sin pulso: la carga se calcula con el ritmo o el tiempo.");

  return {
    etiqueta,
    texto: frases.slice(0, 3).join(" ") || `${formatoMinutos(a.duracionS)} de actividad.`,
  };
}
