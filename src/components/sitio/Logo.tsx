import Link from "next/link";

/**
 * La marca "Pista en U" (elegida el 2026-12-09): la U de Umbral dibujada como la curva de una
 * pista de atletismo, con dos carriles. Versión gruesa para que se lea en tamaño pestaña.
 */
export function Marca({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="18" fill="#0f1219" />
      <path
        d="M17 14v20a15 15 0 0 0 30 0V14"
        fill="none"
        stroke="#d4ff3a"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M27 14v20a5 5 0 0 0 10 0V14"
        fill="none"
        stroke="#f4f5f1"
        strokeOpacity="0.6"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Logo() {
  return (
    <Link
      href="/"
      className="flex min-h-11 items-center gap-2.5 rounded-lg pr-2"
      aria-label="Umbral, inicio"
    >
      <Marca />
      <span className="text-[1.15rem] font-semibold tracking-[-0.03em]">Umbral</span>
    </Link>
  );
}
