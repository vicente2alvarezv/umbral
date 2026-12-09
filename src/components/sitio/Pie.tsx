import Link from "next/link";

export function Pie() {
  return (
    <footer className="border-t border-border pb-[calc(var(--tabbar-height)+env(safe-area-inset-bottom)+1rem)] md:pb-0">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 text-sm text-text-muted md:grid-cols-[1.4fr_1fr_1fr] md:px-6">
        <div className="max-w-md space-y-2">
          <p className="font-semibold text-text">Umbral</p>
          <p>
            Un entrenador para correr que ajusta tu plan con tus datos. Es una guía de
            entrenamiento, no un consejo médico: ante dolor, mareos o síntomas raros, consulta a un
            profesional de la salud.
          </p>
        </div>
        <ul className="space-y-2">
          <li>
            <Link className="hover:text-text" href="/metodologia">
              Cómo funciona y fuentes
            </Link>
          </li>
          <li>
            <Link className="hover:text-text" href="/examenes">
              Exámenes de sangre (pronto)
            </Link>
          </li>
          <li>
            <Link className="hover:text-text" href="/privacidad">
              Privacidad
            </Link>
          </li>
        </ul>
        <p className="text-text-subtle">
          Tus datos se guardan solo en este navegador. Compatible con Strava y con archivos de
          Garmin.
        </p>
      </div>
    </footer>
  );
}
