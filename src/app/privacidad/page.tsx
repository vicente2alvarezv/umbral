import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacidad" };

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 md:px-6 md:py-10">
      <p className="etiqueta">Privacidad · borrador pendiente de revisión legal</p>
      <h1 className="text-3xl font-semibold tracking-[-0.03em]">Tus datos de salud son tuyos</h1>
      <div className="space-y-4 leading-relaxed text-text-muted">
        <p>
          <strong className="text-text">Dónde se guardan.</strong> Tu plan, tus actividades y tus
          registros de cada mañana se guardan solo en este navegador (almacenamiento local). Umbral
          no tiene cuentas ni una base de datos con tu información.
        </p>
        <p>
          <strong className="text-text">Strava.</strong> Si conectas Strava, el permiso de acceso
          queda en una cookie cifrada en tu navegador. Cuando pides tus actividades, el servidor de
          Umbral se las pide a Strava y te las entrega sin guardarlas. Umbral solo lee: no publica
          ni cambia nada. Puedes desconectar en Conectar o desde la configuración de Strava.
        </p>
        <p>
          <strong className="text-text">Archivos de tu reloj.</strong> Los .fit, .gpx y .tcx se leen
          en tu propio equipo; no se suben a ningún servidor.
        </p>
        <p>
          <strong className="text-text">Borrar.</strong> En Conectar → Tus datos puedes exportar
          todo o borrarlo en un toque.
        </p>
        <p>
          <strong className="text-text">Salud.</strong> Umbral es una guía de entrenamiento, no un
          servicio médico. Ante dolor en el pecho, mareos, desmayos o un dolor que no se va,
          consulta a un profesional.
        </p>
      </div>
    </div>
  );
}
