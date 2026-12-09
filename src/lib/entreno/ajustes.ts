import { cargasPorDia, razonCarga, serieDeCarga, type DiaCarga } from "./carga";
import { disposicionDe, type Disposicion } from "./disposicion";
import { diaDeIso, diasEntre, lunesDe, sumarDias, type Dia } from "./fechas";
import { formatoKm, formatoNumero, formatoRitmo } from "./formato";
import { generarPlan, ritmoDeCarrera, semanaDe } from "./plan";
import {
  DISTANCIAS,
  type Actividad,
  type Chequeo,
  type Perfil,
  type Plan,
  type Sesion,
} from "./tipos";
import { predecirTiempo, vdotPorPulso } from "./vdot";
import { mediana, pulsoBase, type PulsoBase } from "./zonas";

// El entrenador: mira lo que hiciste y cómo amaneciste, y ajusta lo que viene.
// Cada ajuste dice qué cambió y por qué, con tus números. Nada se cambia en silencio.

export type Ajuste = {
  id: string;
  tipo: "volumen" | "intensidad" | "ritmos" | "descanso" | "aviso" | "bien";
  titulo: string;
  porque: string;
  cambio?: string;
};

export type EstadoSesion = "hecha" | "parcial" | "saltada" | "pendiente" | "hoy" | "movida";

export type SesionViva = Sesion & {
  estado: EstadoSesion;
  /** Actividad que la cumplió (si hay). */
  actividad?: Actividad;
  /** Km del plan original, si el entrenador los cambió. */
  kmOriginal?: number;
  tipoOriginal?: Sesion["tipo"];
};

export type Analisis = {
  plan: Plan;
  /** Plan con los ajustes aplicados y el estado de cada sesión. */
  sesiones: SesionViva[];
  ajustes: Ajuste[];
  pulso: PulsoBase;
  carga: DiaCarga[];
  hoyCarga?: DiaCarga;
  razon: number | null;
  disposicion: Disposicion;
  vdotEstimado: number | null;
  /** Tiempo que predice tu forma actual para la carrera objetivo (s). */
  prediccion: number;
  semanaPasada?: { planificado: number; hecho: number };
};

const carrerasDe = (as: Actividad[]) => as.filter((a) => a.deporte === "carrera");

/**
 * VDOT que muestran tus rodajes recientes por el pulso (mediana de los 5 mejores de las
 * últimas 6 semanas). Solo rodajes de 20 a 150 minutos con pulso medio.
 */
export function estimarVdot(actividades: Actividad[], base: PulsoBase, hoy: Dia): number | null {
  const valores = carrerasDe(actividades)
    .filter((a) => {
      const d = diasEntre(diaDeIso(a.inicio), hoy);
      return (
        d >= 0 &&
        d <= 42 &&
        a.fcMedia &&
        a.duracionS >= 1200 &&
        a.duracionS <= 9000 &&
        a.distanciaM > 0
      );
    })
    .map((a) => vdotPorPulso(a.distanciaM / a.duracionS, a.fcMedia!, base.fcReposo, base.fcMax))
    .filter((x): x is number => x != null)
    .sort((a, b) => b - a)
    .slice(0, 5);
  if (valores.length < 3) return null;
  return Math.round(mediana(valores) * 10) / 10;
}

function emparejar(plan: Plan, actividades: Actividad[], hoy: Dia): SesionViva[] {
  const porDia = new Map<Dia, Actividad[]>();
  for (const a of carrerasDe(actividades)) {
    const d = diaDeIso(a.inicio);
    porDia.set(d, [...(porDia.get(d) ?? []), a]);
  }
  return plan.semanas.flatMap((s) =>
    s.sesiones.map((ses): SesionViva => {
      const hechas = porDia.get(ses.fecha) ?? [];
      const km = hechas.reduce((t, a) => t + a.distanciaM / 1000, 0);
      const actividad = hechas.sort((a, b) => b.distanciaM - a.distanciaM)[0];
      const pasado = diasEntre(ses.fecha, hoy) > 0;
      let estado: EstadoSesion = ses.fecha === hoy ? "hoy" : pasado ? "saltada" : "pendiente";
      if (km > 0) estado = km >= ses.km * 0.8 ? "hecha" : "parcial";
      return { ...ses, estado, actividad };
    }),
  );
}

function escalar(s: SesionViva, factor: number): SesionViva {
  if (s.tipo === "carrera" || s.tipo === "descanso") return s;
  const km = Math.max(3, Math.round(s.km * factor * 2) / 2);
  if (km === s.km) return s;
  // El texto de la sesión nombra sus kilómetros: se actualizan para que no contradiga la cifra.
  const detalle = s.detalle.split(formatoKm(s.km)).join(formatoKm(km));
  return { ...s, kmOriginal: s.kmOriginal ?? s.km, km, detalle };
}

function aSuave(s: SesionViva, plan: Plan): SesionViva {
  return {
    ...s,
    tipoOriginal: s.tipo,
    tipo: "suave",
    clave: false,
    titulo: "Trote suave (cambiado)",
    detalle: `Era "${s.titulo}". Hoy toca suave: ${formatoKm(s.km)} a ritmo de conversación. Lo fuerte vuelve cuando tu cuerpo esté listo.`,
    ritmo: { ...plan.ritmos.suave },
    zona: 2,
  };
}

export type Entrada = {
  plan: Plan;
  actividades: Actividad[];
  chequeos: Chequeo[];
  perfil: Perfil;
  hoy: Dia;
};

export function analizar({
  plan: planBase,
  actividades,
  chequeos,
  perfil,
  hoy,
}: Entrada): Analisis {
  const ajustes: Ajuste[] = [];
  const pulso = pulsoBase(perfil, actividades, chequeos);

  // 1. ¿Tu forma cambió? Si los rodajes muestran otro VDOT, se rehacen los ritmos (no el volumen).
  let plan = planBase;
  const vdotEstimado = estimarVdot(actividades, pulso, hoy);
  if (vdotEstimado != null) {
    const dif = vdotEstimado - planBase.vdot;
    if (dif >= 1.5 || dif <= -2) {
      const nuevo = Math.round((planBase.vdot + Math.max(-2, Math.min(2, dif))) * 10) / 10;
      const rehecho = generarPlan(planBase.objetivo, planBase.creado, nuevo);
      // Las semanas ya pasadas quedan como estaban; desde esta semana rigen los ritmos nuevos.
      const lunes = lunesDe(hoy);
      plan = {
        ...rehecho,
        semanas: rehecho.semanas.map((s, i) =>
          diasEntre(s.inicio, lunes) > 0 ? (planBase.semanas[i] ?? s) : s,
        ),
      };
      const antes = formatoRitmo(planBase.ritmos.umbral);
      const despues = formatoRitmo(plan.ritmos.umbral);
      ajustes.push({
        id: "ritmos",
        tipo: "ritmos",
        titulo:
          dif > 0
            ? "Estás más en forma: tus ritmos bajan"
            : "Tus ritmos se ajustan a cómo estás hoy",
        porque: `Tus últimos rodajes, comparando ritmo con pulso, muestran una forma de ${formatoNumero(vdotEstimado, 1)} puntos VDOT; tu plan estaba hecho para ${formatoNumero(planBase.vdot, 1)}.`,
        cambio: `Ritmo de umbral: de ${antes} a ${despues}. Suave: ${formatoRitmo(plan.ritmos.suave.min, false)}–${formatoRitmo(plan.ritmos.suave.max)}.`,
      });
    }
  }

  let sesiones = emparejar(plan, actividades, hoy);

  // Carga, fatiga y frescura
  const velUmbral = 1000 / plan.ritmos.umbral;
  const carga = serieDeCarga(cargasPorDia(actividades, pulso, velUmbral, perfil.sexo), hoy);
  const hoyCarga = carga[carga.length - 1];
  const razon = razonCarga(hoyCarga);
  const disposicion = disposicionDe(chequeos, hoy, hoyCarga);

  const lunes = lunesDe(hoy);
  const restoSemana = (s: SesionViva) =>
    diasEntre(s.fecha, hoy) <= 0 &&
    diasEntre(lunes, s.fecha) < 7 &&
    s.estado !== "hecha" &&
    s.estado !== "parcial";

  // 2. Cumplimiento de la semana pasada
  const lunesPasado = sumarDias(lunes, -7);
  const semPasada = sesiones.filter(
    (s) => diasEntre(lunesPasado, s.fecha) >= 0 && diasEntre(s.fecha, lunes) > 0,
  );
  let semanaPasada: Analisis["semanaPasada"];
  if (semPasada.length) {
    const planificado = semPasada.reduce((t, s) => t + s.km, 0);
    const hecho = carrerasDe(actividades)
      .filter((a) => {
        const d = diaDeIso(a.inicio);
        return diasEntre(lunesPasado, d) >= 0 && diasEntre(d, lunes) > 0;
      })
      .reduce((t, a) => t + a.distanciaM / 1000, 0);
    semanaPasada = { planificado, hecho };
    const cumplimiento = planificado > 0 ? hecho / planificado : 1;
    if (cumplimiento < 0.6) {
      const tope = Math.max(hecho * 1.15, 10);
      const estaSemana = sesiones.filter(restoSemana).reduce((t, s) => t + s.km, 0);
      if (estaSemana > tope) {
        const factor = Math.max(0.5, tope / estaSemana);
        sesiones = sesiones.map((s) => (restoSemana(s) ? escalar(s, factor) : s));
        ajustes.push({
          id: "cumplimiento",
          tipo: "volumen",
          titulo: "Esta semana subimos de a poco",
          porque: `La semana pasada corriste ${formatoKm(hecho)} de los ${formatoKm(planificado, 0)} del plan. Saltar de golpe al volumen planeado es la forma más común de lesionarse.`,
          cambio: `Lo que queda de esta semana baja a ~${formatoKm(tope, 0)} en total.`,
        });
      }
    } else if (cumplimiento > 1.2) {
      ajustes.push({
        id: "exceso",
        tipo: "aviso",
        titulo: "Corriste más de lo planeado",
        porque: `La semana pasada hiciste ${formatoKm(hecho)} y el plan decía ${formatoKm(planificado, 0)}. Está bien si te sentiste bien, pero más no siempre es mejor: el plan no sube más por eso.`,
      });
    } else if (cumplimiento >= 0.9) {
      ajustes.push({
        id: "cumplida",
        tipo: "bien",
        titulo: "Semana cumplida",
        porque: `Corriste ${formatoKm(hecho)} de ${formatoKm(planificado, 0)} planeados. Seguimos según el plan.`,
      });
    }
  }

  // 3. Fatiga contra estado físico (razón aguda:crónica)
  if (razon != null && razon > 1.5) {
    let cambiada = false;
    sesiones = sesiones.map((s) => {
      if (!restoSemana(s)) return s;
      let nueva = escalar(s, 0.8);
      if (!cambiada && nueva.clave && nueva.tipo !== "largo" && nueva.tipo !== "carrera") {
        nueva = aSuave(nueva, plan);
        cambiada = true;
      }
      return nueva;
    });
    ajustes.push({
      id: "carga-alta",
      tipo: "intensidad",
      titulo: "Tu fatiga subió muy rápido",
      porque: `Tu carga de los últimos 7 días es ${formatoNumero(razon, 2)} veces tu promedio de 6 semanas. Sobre 1,5 el riesgo de lesión sube claramente.`,
      cambio: "El resto de la semana baja 20 % y una sesión fuerte pasa a suave.",
    });
  } else if (razon != null && razon > 1.3) {
    sesiones = sesiones.map((s) => (restoSemana(s) ? escalar(s, 0.9) : s));
    ajustes.push({
      id: "carga-media",
      tipo: "volumen",
      titulo: "Fatiga algo alta: bajamos un poco",
      porque: `Tu carga de 7 días es ${formatoNumero(razon, 2)} veces tu promedio de 6 semanas (lo cómodo es entre 0,8 y 1,3).`,
      cambio: "El resto de la semana baja 10 %.",
    });
  }

  // 4. Cómo amaneciste: solo cambia la sesión de hoy
  const dolorReciente = chequeos.some(
    (c) => (c.dolor ?? 0) >= 3 && diasEntre(c.fecha, hoy) >= 0 && diasEntre(c.fecha, hoy) <= 2,
  );
  sesiones = sesiones.map((s) => {
    if (s.fecha !== hoy || s.estado === "hecha" || s.tipo === "carrera") return s;
    if (disposicion.nivel === "descanso" || dolorReciente)
      return {
        ...s,
        tipoOriginal: s.tipo,
        kmOriginal: s.kmOriginal ?? s.km,
        tipo: "descanso",
        km: 0,
        clave: false,
        titulo: "Descanso (cambiado)",
        detalle: `Era "${s.titulo}". ${disposicion.consejo}`,
        ritmo: undefined,
        zona: undefined,
      };
    if (disposicion.nivel === "suave" && s.clave && s.tipo !== "largo")
      return aSuave(escalar(s, 0.75), plan);
    if (disposicion.nivel === "suave") return escalar(s, 0.8);
    return s;
  });
  if (disposicion.nivel !== "listo" && disposicion.conRegistro) {
    const deHoy = sesiones.find((s) => s.fecha === hoy && s.estado !== "hecha");
    const titulo =
      disposicion.nivel === "descanso"
        ? "Hoy descansas"
        : deHoy?.tipoOriginal && deHoy.tipoOriginal !== "suave"
          ? "La sesión fuerte de hoy pasa a suave"
          : deHoy?.kmOriginal
            ? `Hoy, más corto: ${formatoKm(deHoy.km)} en vez de ${formatoKm(deHoy.kmOriginal)}`
            : "Hoy, con cuidado";
    ajustes.push({
      id: "hoy",
      tipo: disposicion.nivel === "descanso" ? "descanso" : "intensidad",
      titulo,
      porque:
        disposicion.senales
          .filter((x) => x.peso < 0)
          .map((x) => x.texto)
          .join(". ") + ".",
      cambio:
        deHoy && (deHoy.tipoOriginal || deHoy.kmOriginal) && disposicion.nivel !== "descanso"
          ? "Ya quedó cambiado en tu sesión de hoy. Lo fuerte se mueve, no se acumula."
          : disposicion.consejo,
    });
  }

  // 5. Sesiones clave saltadas en los últimos 7 días: no se acumulan
  const saltadas = sesiones.filter(
    (s) =>
      s.clave && s.estado === "saltada" && diasEntre(s.fecha, hoy) <= 7 && s.tipo !== "carrera",
  );
  if (saltadas.length) {
    ajustes.push({
      id: "saltadas",
      tipo: "aviso",
      titulo:
        saltadas.length === 1
          ? `No hiciste "${saltadas[0]!.titulo}"`
          : `Te saltaste ${saltadas.length} sesiones clave`,
      porque:
        "No las recuperes sumándolas a otro día: dos sesiones fuertes seguidas cansan más de lo que aportan. Seguimos con lo que viene.",
    });
  }

  // 6. Fondos largos demasiado rápidos
  const largoRapido = sesiones.find(
    (s) =>
      s.tipo === "largo" &&
      s.actividad &&
      diasEntre(s.fecha, hoy) <= 10 &&
      diasEntre(s.fecha, hoy) > 0 &&
      s.actividad.duracionS / (s.actividad.distanciaM / 1000) < plan.ritmos.suave.min - 10 &&
      s.zona === 2,
  );
  if (largoRapido?.actividad) {
    const ritmo = largoRapido.actividad.duracionS / (largoRapido.actividad.distanciaM / 1000);
    ajustes.push({
      id: "largo-rapido",
      tipo: "aviso",
      titulo: "Tu fondo fue más rápido de lo planeado",
      porque: `Lo hiciste a ${formatoRitmo(ritmo)} y el plan decía ${formatoRitmo(plan.ritmos.suave.min)} o más lento. El fondo suave entrena la resistencia; hacerlo rápido te cansa para la semana sin entrenar más.`,
    });
  }

  const vdotPrediccion = vdotEstimado != null ? (vdotEstimado + plan.vdot) / 2 : plan.vdot;
  const prediccion = predecirTiempo(vdotPrediccion, DISTANCIAS[plan.objetivo.distancia].metros);

  return {
    plan,
    sesiones,
    ajustes,
    pulso,
    carga,
    hoyCarga,
    razon,
    disposicion,
    vdotEstimado,
    prediccion,
    semanaPasada,
  };
}

export function sesionesDeSemana(a: Analisis, dia: Dia): SesionViva[] {
  const s = semanaDe(a.plan, dia);
  if (!s) return [];
  return a.sesiones.filter(
    (x) => diasEntre(s.inicio, x.fecha) >= 0 && diasEntre(s.inicio, x.fecha) < 7,
  );
}

export { ritmoDeCarrera };
