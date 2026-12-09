# Umbral — plan

## El problema

Quien entrena para una carrera baja un plan en PDF o usa uno de una app. Ese plan no sabe que dormiste
mal, que vienes de una semana con fiebre ni que estás más en forma de lo que creías. Los relojes (Garmin,
Coros, Apple) miden todo, pero no cambian el plan ni explican qué hacer. Un entrenador humano sí lo hace,
pero cuesta caro. Umbral es ese entrenador: toma los datos que ya tienes y ajusta el plan cada día,
mostrando sus cálculos.

## Riesgos investigados (2026-12-09)

| Riesgo         | Qué se sabe                                                                                                                                                                                                                                                                                            | Cómo lo rodea el diseño                                                                                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| API de Garmin  | La conexión directa (Garmin Connect Developer Program: Health/Activity API) exige postular como empresa y aprobación. Revisado el 2026-12-09: Garmin tiene **pausadas las solicitudes nuevas** (sin fecha de reapertura, según su foro y the5krunner, sep 2026). Sin costo de licencia según terceros. | Archivos .fit/.gpx/.tcx/.zip leídos en el navegador + vía Strava (Garmin se sincroniza solo con Strava). Postular cuando haya usuarios.                                       |
| API de Strava  | Las apps nuevas parten con capacidad para 1 atleta (el dueño) hasta que Strava revisa la app y sube el cupo. Exige mostrar "Compatible con Strava" y usar su botón oficial. Los datos solo pueden mostrarse a su dueño.                                                                                | Conexión lista en código; se habilita con `STRAVA_CLIENT_ID/SECRET`. Antes de abrir al público: pedir aumento de cupo y poner el botón oficial. Cada persona ve solo lo suyo. |
| Datos de salud | Pulso, sueño y exámenes son datos sensibles (Ley 21.719, vigente desde dic 2026).                                                                                                                                                                                                                      | Sin base de datos: todo vive en el navegador. Exportar y borrar en un toque. Exámenes (M3) con consentimiento explícito.                                                      |
| Consejo médico | Un entrenador automático no puede diagnosticar.                                                                                                                                                                                                                                                        | Avisos claros; con dolor que impide correr, descanso y derivar a un profesional.                                                                                              |
| Evidencia      | El índice fatiga/estado físico (ACWR) se discute en la literatura.                                                                                                                                                                                                                                     | Se usa como alerta prudente y se dice en la metodología.                                                                                                                      |

## Hitos

- **M1 — Entrenador local (hecho, 2026-12-09):** portada con animación, crear plan, Hoy, Plan,
  Actividades, Conectar (archivos + Strava listo para activar), registro de la mañana, ajustes con razón,
  metodología con fuentes, atleta de ejemplo, privacidad. Pruebas unitarias y de navegador.
- **M2 — Strava en vivo:** crear la app en strava.com/settings/api, poner las llaves en Vercel, pedir
  aumento de cupo, botón oficial. Sincronizar al abrir el sitio. Traer "streams" para el despegue del
  pulso en actividades de Strava.
- **M2b — Mi perfil (hecho, 2026-12-09, pedido por la persona):** apenas alguien conecta Strava o sube
  archivos, `/perfil` lo analiza sin plan: horas por deporte, carga de todos los deportes, reparto de
  intensidad, competencias encadenadas (triatlón), nivel corriendo, zonas. Cada actividad trae un
  comentario. Primer caso real: una triatleta (nado, bici, trote y fuerza; 70.3 el 29 nov).
- **M3 — Exámenes de sangre (pedido por la persona):** subir PDF o foto; Claude (visión, salida
  estructurada con Zod) extrae marcadores y rangos; se cruzan con el entrenamiento (ferritina baja + pulso
  alto en rodajes suaves, etc.). Requiere API de Claude (costo por uso, se avisa antes) y consentimiento.
- **M4 — Cuentas opcionales:** Supabase (login por código) para sincronizar entre teléfono y
  computador, con RLS. Solo si la persona lo quiere: hoy local-first es una ventaja de privacidad.
- **M5 — Entrenador con IA:** nota semanal escrita por Claude sobre los mismos números (sin reemplazar
  las reglas). Triatlón (natación y bici en el plan).

## Pendientes explícitos

- Strava habilitado el 2026-12-09 (cupo 1 atleta). Falta subir a 10 (la persona entra a Strava en el
  navegador de la app) y, para abrir al público, pedir más cupo con el botón oficial.
- Garmin directo: postular cuando Garmin reabra las solicitudes. Mientras, Strava y archivos.
- El plan sigue siendo solo de trote: para triatletas, sumar natación y bici al plan (M5).
- Probar en un iPhone y un Android reales y dentro del navegador de Instagram/WhatsApp.
- Probar con archivos .fit reales de un Garmin (hoy probado con GPX sintético en las pruebas).
- Revisión legal de la página de privacidad (marcada como borrador).
- Revisar marca "Umbral" en INAPI y dominio en NIC Chile antes de difundir.
