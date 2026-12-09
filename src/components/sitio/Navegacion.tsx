"use client";

import { Activity, CalendarRange, Link2, Sun, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAVEGACION } from "@/config/sitio";
import { Logo } from "./Logo";

const ICONOS = {
  "/perfil": UserRound,
  "/hoy": Sun,
  "/plan": CalendarRange,
  "/actividades": Activity,
  "/conectar": Link2,
} as const;

function activo(ruta: string, href: string) {
  return ruta === href || ruta.startsWith(`${href}/`);
}

export function Cabecera() {
  const ruta = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/80 backdrop-blur-md">
      <div className="mx-auto flex h-(--header-height) max-w-6xl items-center gap-2 px-4 md:px-6">
        <Logo />
        <nav aria-label="Principal" className="ml-6 hidden items-center gap-1 md:flex">
          {NAVEGACION.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={activo(ruta, n.href) ? "page" : undefined}
              className="flex min-h-11 items-center rounded-full px-3.5 text-[0.95rem] font-medium text-text-muted transition-colors hover:text-text aria-[current=page]:bg-surface-2 aria-[current=page]:text-text"
            >
              {n.nombre}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <Link
            href="/metodologia"
            className="hidden min-h-11 items-center rounded-full px-3 text-[0.95rem] text-text-muted hover:text-text lg:flex"
          >
            Cómo funciona
          </Link>
          <Link href="/empezar" className="boton boton-volt !min-h-10 !px-4 text-sm">
            Crear mi plan
          </Link>
        </div>
      </div>
    </header>
  );
}

/** Barra inferior tipo app en el celular: los cinco destinos a la mano del pulgar. */
export function BarraInferior() {
  const ruta = usePathname();
  if (ruta === "/" || ruta.startsWith("/empezar")) return null;
  return (
    <nav
      aria-label="Secciones"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-bg/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto grid h-(--tabbar-height) max-w-md grid-cols-5">
        {NAVEGACION.map((n) => {
          const Icono = ICONOS[n.href];
          const esta = activo(ruta, n.href);
          return (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={esta ? "page" : undefined}
                className="flex h-full flex-col items-center justify-center gap-1 text-[0.72rem] font-medium text-text-subtle aria-[current=page]:text-volt"
              >
                <Icono
                  aria-hidden="true"
                  className="size-[1.35rem]"
                  strokeWidth={esta ? 2.4 : 1.8}
                />
                {n.nombre}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
