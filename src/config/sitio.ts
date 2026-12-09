export const SITIO = {
  nombre: "Umbral",
  frase: "Tu entrenador para correr, que se ajusta con tus datos",
  descripcion:
    "Umbral arma tu plan para un 5K, 10K, media maratón o maratón y lo ajusta cada día con lo que corres en Strava o Garmin y con cómo amaneces: pulso, sueño y energía.",
  url: process.env.NEXT_PUBLIC_SITIO_URL ?? "https://umbral-entrena.vercel.app",
};

export const NAVEGACION = [
  { href: "/perfil", nombre: "Perfil" },
  { href: "/hoy", nombre: "Hoy" },
  { href: "/plan", nombre: "Plan" },
  { href: "/actividades", nombre: "Actividades" },
  { href: "/conectar", nombre: "Conectar" },
] as const;
