import { z } from "zod";

// Todo lo que entra (Strava, archivos, lo guardado en el navegador) pasa por estos esquemas.

const dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const DEPORTES = ["carrera", "bici", "natacion", "fuerza", "otro"] as const;
export type Deporte = (typeof DEPORTES)[number];

export const actividadSchema = z.object({
  id: z.string(),
  fuente: z.enum(["strava", "archivo", "ejemplo"]),
  /** Fecha y hora local de inicio, ISO sin zona ("2026-12-09T07:30:00"). */
  inicio: z.string(),
  deporte: z.enum(DEPORTES),
  nombre: z.string(),
  distanciaM: z.number().nonnegative(),
  /** Tiempo en movimiento. */
  duracionS: z.number().positive(),
  desnivelM: z.number().nonnegative().optional(),
  fcMedia: z.number().positive().optional(),
  fcMax: z.number().positive().optional(),
  /** Velocidad (m/s) y pulso medio de cada mitad: sirven para ver si el pulso se "despega". */
  mitades: z
    .object({
      vel1: z.number().positive(),
      vel2: z.number().positive(),
      fc1: z.number().positive(),
      fc2: z.number().positive(),
    })
    .optional(),
});
export type Actividad = z.infer<typeof actividadSchema>;

export const chequeoSchema = z.object({
  fecha: dia,
  /** Pulso en reposo al despertar (ppm). */
  fcReposo: z.number().min(25).max(130).optional(),
  /** Variabilidad del pulso (rMSSD, ms), como la entrega Garmin o un anillo. */
  vfc: z.number().min(5).max(250).optional(),
  /** Horas de sueño. */
  sueno: z.number().min(0).max(16).optional(),
  /** 1 = sin energía … 5 = excelente. */
  energia: z.number().int().min(1).max(5).optional(),
  /** 0 = nada, 1 = molestia leve, 2 = molesta al correr, 3 = no puedo correr. */
  dolor: z.number().int().min(0).max(3).optional(),
});
export type Chequeo = z.infer<typeof chequeoSchema>;

export const DISTANCIAS = {
  "5k": { metros: 5000, nombre: "5 km", corto: "5K" },
  "10k": { metros: 10000, nombre: "10 km", corto: "10K" },
  "21k": { metros: 21097.5, nombre: "Media maratón", corto: "21K" },
  "42k": { metros: 42195, nombre: "Maratón", corto: "42K" },
} as const;
export type DistanciaObjetivo = keyof typeof DISTANCIAS;

export const perfilSchema = z.object({
  nombre: z.string().max(40).optional(),
  sexo: z.enum(["f", "m", "x"]).optional(),
  edad: z.number().int().min(12).max(95).optional(),
  fcMax: z.number().min(120).max(230).optional(),
  fcReposo: z.number().min(25).max(110).optional(),
  /** Pulso de umbral (el de una carrera de ~1 hora a tope). */
  fcUmbral: z.number().min(100).max(220).optional(),
});
export type Perfil = z.infer<typeof perfilSchema>;

export const objetivoSchema = z.object({
  distancia: z.enum(["5k", "10k", "21k", "42k"]),
  fecha: dia,
  nombreCarrera: z.string().max(60).optional(),
  /** Una marca reciente (de los últimos ~3 meses), para calcular los ritmos. */
  marca: z.object({ distanciaM: z.number().positive(), tiempoS: z.number().positive() }).optional(),
  /** Si no hay marca: el ritmo al que trota cómodo (s/km). */
  ritmoComodo: z.number().min(180).max(720).optional(),
  kmSemana: z.number().min(0).max(250),
  diasPorSemana: z.number().int().min(3).max(6),
  /** 0 = lunes … 6 = domingo */
  diaLargo: z.number().int().min(0).max(6),
});
export type Objetivo = z.infer<typeof objetivoSchema>;

export const TIPOS_SESION = [
  "suave",
  "largo",
  "umbral",
  "series",
  "ritmo",
  "rectas",
  "descanso",
  "carrera",
] as const;
export type TipoSesion = (typeof TIPOS_SESION)[number];

export const FASES = ["base", "construccion", "especifico", "afinamiento", "carrera"] as const;
export type Fase = (typeof FASES)[number];

export type Rango = { min: number; max: number };

export type Sesion = {
  id: string;
  fecha: string;
  tipo: TipoSesion;
  km: number;
  titulo: string;
  detalle: string;
  /** Ritmo objetivo en s/km (min = más rápido). */
  ritmo?: Rango;
  /** Zona de pulso objetivo (1 a 5). */
  zona?: number;
  /** ¿Es una sesión clave de la semana? */
  clave: boolean;
};

export type Semana = {
  n: number;
  inicio: string;
  fase: Fase;
  descarga: boolean;
  km: number;
  sesiones: Sesion[];
};

export type Ritmos = {
  suave: Rango;
  maraton: number;
  media: number;
  umbral: number;
  series: number;
  rapido: number;
};

export type Plan = {
  creado: string;
  vdot: number;
  objetivo: Objetivo;
  ritmos: Ritmos;
  semanas: Semana[];
};
