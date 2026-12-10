# Umbral — decisiones

Cada decisión con su razón. "Aprobada" = la persona la confirmó; "propuesta" = la tomé yo para avanzar
(la persona pidió el 2026-12-09 no preguntar y mejorar juntos después).

- **D1 · Nombre "Umbral"** (propuesta). Por el umbral de lactato, el ritmo que más pesa al entrenar
  fondo, y por "cruzar el umbral" de la meta. Corto, en español, sin conflicto visible en Vercel/GitHub.
- **D2 · Local-first, sin base de datos** (propuesta). Son datos de salud: guardarlos solo en el
  navegador evita custodiarlos, simplifica la ley 21.719 y no requiere cuentas para empezar. Contra:
  no se sincroniza entre dispositivos (se exporta/importa). Supabase queda para M4.
- **D3 · Reglas explicables antes que IA** (propuesta). El plan y los ajustes salen de fórmulas
  publicadas (Daniels, Banister, Karvonen, Swain) en funciones puras y probadas. Así cada cambio se
  explica con números y no cuesta dinero por uso. La IA (Claude) entra en M3 (exámenes) y M5 (notas).
- **D4 · Strava por OAuth con cookie cifrada** (propuesta). El servidor pide las actividades y las
  entrega al navegador sin guardarlas. La llave de cifrado se deriva del secreto de Strava: no hay otro
  secreto que administrar.
- **D5 · Garmin por archivos y vía Strava** (propuesta). La API oficial de Garmin exige aprobación de
  empresa; los archivos .fit/.zip se leen en el navegador sin subirlos.
- **D6 · Identidad** (propuesta). Noche azulada (#06070b), texto blanco cálido, acento volt #d4ff3a
  (color de ropa de correr) solo para lo tocable; Geist y Geist Mono. Paleta de gráficos validada con
  la guía de visualización (forma azul, fatiga naranja; zonas siempre con número).
- **D7 · Portada "la temporada en 3D"** (propuesta, siguiendo la skill visuales-que-explican). Cada
  punto es un km del plan; capítulos que avanzan solos (plan → lo corrido → un mal día → su forma) con
  pausa. Todos los números salen del motor real sobre el atleta de ejemplo, marcado como ejemplo.
- **D8 · El plan se guarda como {creado, vdot} y se regenera** (técnica). Los ajustes se calculan al
  vuelo sobre el plan base, así nunca se pierden ni se acumulan cambios silenciosos.
- **D9 · Cambios de ritmo acotados** (técnica). La forma estimada por pulso cambia los ritmos solo si se
  aleja 1,5 puntos VDOT (hacia arriba) o 2 (hacia abajo), y como máximo 2 puntos por ajuste. Las semanas
  pasadas no cambian.
- **D10 · Sesiones saltadas no se recuperan** (entrenamiento). Amontonar sesiones fuertes cansa más de
  lo que aporta; se avisa y se sigue.
- **D11 · Campos numéricos como texto** (técnica). `type=number` rechaza "7,5" en navegadores en
  español; se usa `inputMode="decimal"` y se acepta coma.
- **D13 · "Mi perfil" analiza sin plan** (pedida por la persona el 2026-12-09). Al conectar, lo primero
  es el análisis de la persona, no crear un plan: la carga suma todos los deportes (TRIMP por pulso),
  el nivel corriendo sale de la mejor carrera continua de 3 meses (sin contar el trote de un triatlón)
  y lo estimado se dice como estimado. Tras la primera sincronización con Strava se abre `/perfil`.
- **D14 · Duplicados del rodillo** (técnica). MyWhoosh/Zwift y el reloj graban la misma sesión: se
  consideran la misma si son del mismo deporte, empiezan con menos de 3 min y duran lo mismo (±6 %)
  y una no tiene distancia; queda la copia más completa. También se limpia lo ya guardado.
- **D15 · Garmin por ahora vía Strava y archivos** (propuesta). Garmin pausó las solicitudes nuevas
  a su API; se postula apenas reabra.
- **D12 · Portada "Recalculando"** (aprobada por la persona el 2026-12-09; reemplaza a D7). La temporada
  en 3D no se entendía. Tras dos rondas de propuestas, la persona eligió la metáfora del GPS: pasa algo
  (amaneciste cansado, quedó una sesión sin hacer, estás más rápido) y Umbral rehace el camino a la
  carrera, con capítulos que avanzan solos y pausa. Cifras del motor real sobre el atleta de ejemplo.
- **D16 · Portada "Tu semana se reorganiza"** (aprobada por la persona el 2026-12-10; reemplaza a D12).
  Tras tres rondas más, la persona pidió mostrar flexibilidad sin metáforas: pasa algo (llegaste
  tarde, amaneciste mal, te enfermaste), se tacha lo que no fue, aparece "Recalculando…" y se
  reorganizan la semana y el mes perdiendo lo mínimo. El plan sale del motor; los cambios de cada
  caso son un ejemplo con las reglas del motor (src/components/portada/casos.ts). Pendiente: que
  el motor reorganice de verdad los días y semanas siguientes (hoy ajusta el día y la semana).
