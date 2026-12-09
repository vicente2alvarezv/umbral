"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { activarEjemplo } from "@/lib/almacen";

export function BotonesPortada() {
  const router = useRouter();
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Link href="/empezar" className="boton boton-volt !min-h-12 !px-6 text-base">
        Crear mi plan gratis
      </Link>
      <button
        type="button"
        className="boton boton-borde !min-h-12 !px-6 text-base"
        onClick={() => {
          activarEjemplo(true);
          router.push("/hoy");
        }}
      >
        Ver un atleta de ejemplo
      </button>
    </div>
  );
}
