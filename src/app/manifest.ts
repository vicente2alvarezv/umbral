import type { MetadataRoute } from "next";
import { SITIO } from "@/config/sitio";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITIO.nombre} · Tu entrenador para correr`,
    short_name: SITIO.nombre,
    description: SITIO.descripcion,
    start_url: "/hoy",
    display: "standalone",
    background_color: "#06070b",
    theme_color: "#06070b",
    lang: "es-CL",
    icons: [
      { src: "/icono-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icono-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icono-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
