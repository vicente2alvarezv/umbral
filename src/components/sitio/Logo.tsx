import Link from "next/link";

/** La marca: una línea de pulso que cruza un umbral (la raya horizontal). */
export function Marca({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#0f1219" />
      <path
        d="M5 19.5h22"
        stroke="#d4ff3a"
        strokeOpacity="0.35"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M5 19.5h5.2l2.4-7.5 3.6 13 3-9.2 1.6 3.7H27"
        fill="none"
        stroke="#d4ff3a"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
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
