---
name: specify
description: >-
  Crea el spec de una feature con el enfoque Requirements-First (estilo Kiro):
  primero requirements.md (requisitos en notación EARS) y, solo cuando Juan lo
  aprueba, delega en el subagente spec-planner la escritura de design.md
  (arquitectura, flujo de datos, interfaces, modelos de datos, manejo de
  errores y estrategia de pruebas) y tasks.md (lista de tareas para construirlo
  y, al final, el registro de decisiones durante la construcción). Hay dos
  puertas de aprobación: los requisitos, y luego design.md y tasks.md juntos. Usa este skill SIEMPRE que Juan diga "specify", "haz el
  spec de...", "escribe los requisitos de...", "quiero especificar esta
  feature", "hagamos requirements y design", "requirements-first", o cuando
  quiera construir una funcionalidad nueva de más de una sesión y necesite
  dejar por escrito qué debe hacer y cómo se va a construir, aunque no diga la
  palabra "spec". No es para bugs ni para ajustes pequeños.
---

# Specify: Requirements-First

Este skill convierte una idea de feature en tres documentos, con dos puertas
de aprobación: primero los requisitos, y después el diseño y las tareas juntos:

1. `requirements.md`: **qué** debe hacer el sistema (comportamiento).
2. `design.md`: **cómo** se va a construir (técnico).
3. `tasks.md`: **en qué pasos** se construye (plan de tareas) y, en una
   sección al final, **qué pasó** al construir (decisiones, desvíos,
   resultados de pruebas). Se aprueba el plan; el registro no se aprueba:
   es un registro.

El orden importa: el diseño se deriva de los requisitos aprobados. Si se
diseña antes de acordar el comportamiento, el diseño termina decidiendo
qué hace la feature sin que nadie lo haya decidido. Por eso los requisitos
tienen su propia puerta y no se avanza sin un "sí" explícito de Juan.

Alcance: este skill escribe `requirements.md` y orquesta el resto: `design.md`
y `tasks.md` los escribe el subagente `spec-planner`, que deja vacía la sección
"Registro de construcción". La construcción en sí no es parte del skill; solo
se describe cómo se anota en ese registro (sección "Durante la construcción"). El skill `planning-tasks`
ya no es parte de este flujo: queda para afinar tareas sueltas de un
`tasks.md` existente.

## Contexto de Juan

Juan es project manager de IT sin perfil técnico y escribe en español.
Redacta todo en español claro. Los requisitos deben poder leerse sin saber
programar; la jerga técnica va en `design.md` y, cuando aparezca, con una
frase que la explique. Es un proyecto de finanzas personales: usa datos de
ejemplo inventados en todos los documentos, nunca movimientos, saldos ni
cuentas reales.

## Cuándo no usarlo

- Corregir un bug o hacer un ajuste pequeño: se hace directo.
- Explorar código sin un objetivo claro: primero hay que tener el objetivo.
- Si la idea aún está difusa ("no sé si vale la pena"), recomienda pensarla
  primero con el skill `brainstorming` y volver aquí cuando esté clara.

## Dónde se guarda

`docs/specs/YYYY-MM-DD-<feature>/requirements.md`, `design.md` y `tasks.md`,
desde la raíz del proyecto.
La fecha es la de hoy (el día en que se empieza el spec) y la feature va en
kebab-case, por ejemplo `docs/specs/2026-12-16-registro-de-gastos/`. Crea las
carpetas si no existen. La fecha ordena los specs cronológicamente y queda
fija: al retomar un spec, reutiliza su carpeta existente en vez de crear una
nueva con otra fecha. Si ya existe una carpeta para esa feature, lee lo que
haya y pregunta si se retoma o se reemplaza; no sobrescribas sin avisar.

## Flujo

### Fase 0: Entender la feature

Antes de escribir, asegúrate de tener claro: qué problema resuelve, quién la
usa, y qué queda fuera. Si el pedido de Juan ya lo dice, no preguntes lo que
ya respondió. Si faltan datos que cambian el resultado, haz como máximo 3
preguntas concretas, juntas en un solo mensaje. Si puedes asumir algo
razonable, asúmelo y déjalo escrito en la sección de supuestos para que Juan
lo corrija.

Revisa el repo (CLAUDE.md, código existente) para no contradecir lo que ya
hay. No inventes stack ni estructura que no exista: si el stack aún no está
definido, dilo en `design.md` como decisión pendiente en lugar de elegir uno
por tu cuenta.

### Fase 1: requirements.md

1. Lee `assets/requirements-template.md` y úsalo como estructura.
2. Redacta cada requisito como historia de usuario más criterios de
   aceptación en notación EARS:

   ```
   WHEN [condición o evento]
   THE SYSTEM SHALL [comportamiento esperado]
   ```

   Mantén `WHEN` y `THE SYSTEM SHALL` en inglés, tal como en EARS, y el resto
   en español. Así el formato es reconocible y cada criterio se puede
   convertir en una prueba.
3. Un criterio, un comportamiento. Que sea verificable: evita "rápido",
   "fácil" o "adecuado" sin un número o un hecho observable al lado.
4. Cubre también los casos incómodos: datos inválidos, vacío, duplicados,
   errores. EARS sirve justamente para obligarte a pensar en todas las
   condiciones, no solo en el camino feliz.
5. Numera los requisitos (R1, R2...) y sus criterios (R1.1, R1.2...) para
   poder trazarlos desde el diseño.
6. Guarda el archivo y haz el **chequeo de calidad** (abajo) antes de
   mostrárselo a Juan.

**Puerta 1.** Presenta un resumen corto (qué requisitos hay y qué supuestos
hiciste), indica la ruta del archivo y pregunta si lo aprueba o qué cambia.
Si pide cambios, edita y vuelve a preguntar. No empieces el diseño hasta
tener su aprobación.

Opcionalmente, ofrece un **análisis de requisitos** antes del diseño:
buscar inconsistencias, ambigüedades, restricciones en conflicto y vacíos.
Hazlo si la feature es compleja o si en el chequeo viste algo dudoso.
Entrega los hallazgos en una lista corta y propone correcciones.

### Fases 2 y 3: delegar en `spec-planner`

Con los requisitos aprobados (Puerta 1), no escribas `design.md` ni `tasks.md`
tú: lanza el subagente `spec-planner` (`.claude/agents/spec-planner.md`) con la
carpeta del spec. Él escribe `design.md` y luego `tasks.md`, ambos en
`Borrador`. No ve esta conversación: pásale solo la ruta. Al volver, revisa lo
que entregó con el chequeo de calidad y presenta a Juan **una sola puerta**
(Puerta 2) para ambos archivos: resumen del diseño, plan (tareas, fases,
bloqueadas), huecos de los requisitos y decisiones pendientes, con las rutas.
Si pide cambios, edítalos o vuelve a lanzar `spec-planner`. Al aprobarse, el
spec queda completo y se puede construir. Las secciones "Criterios de
design.md" y "Criterios de tasks.md" de abajo son lo que `spec-planner` aplica
y lo que tú revisas.

### Criterios de design.md (los aplica `spec-planner`)

1. Lee `assets/design-template.md` y úsalo como estructura.
2. Cada decisión de diseño debe poder rastrearse a uno o más requisitos
   (cita R1, R2.3...). Si un requisito no tiene diseño o el diseño
   introduce algo que ningún requisito pide, corrígelo: o falta un
   requisito o sobra una pieza.
3. Incluye diagramas de secuencia o de componentes en Mermaid donde ayuden
   a ver el flujo; si no aportan, no los pongas.
4. Cuando haya varias formas razonables de resolver algo, deja la elegida y
   en una línea por qué, más la alternativa descartada. Eso evita que Juan
   se pregunte después "¿y por qué no X?".
5. Todo lo que dependa de decisiones no tomadas (stack, base de datos) va
   a "Decisiones pendientes", no se decide en silencio.

### Criterios de tasks.md (los aplica `spec-planner`, después del diseño)

1. La estructura de `tasks.md` es `assets/tasks-template.md`.
2. Convierte el diseño aprobado en tareas ordenadas. Cada tarea es un
   resultado verificable que quepa en una sesión; si lleva "y", son dos.
3. Cada tarea cita los requisitos que cubre (R1.2...), el componente o
   interfaz del diseño y de qué otras tareas depende. Todo requisito debe
   aparecer en al menos una tarea y toda tarea debe citar un requisito: si
   no, falta una tarea o sobra una.
4. Las pruebas van dentro de cada tarea, en "Hecha cuando": una por criterio
   EARS cubierto, con datos inventados. No hay fase de pruebas aparte.
5. Las decisiones pendientes del diseño que bloquean una tarea se listan en
   "Decisiones pendientes que bloquean tareas"; esa tarea nace `[!]`.
6. Deja la sección "Registro de construcción" al final de `tasks.md`, vacía
   y sin entradas de ejemplo (las plantillas de entrada del template van en
   un comentario que se borra al llenar).

**Puerta 2 (diseño y tareas juntos).** Es la que se describe en "Fases 2 y 3":
presenta el resumen del diseño y del plan (tareas, fases, orden, bloqueadas,
huecos del spec), indica las rutas de `design.md` y `tasks.md` y pregunta si
los aprueba. Al aprobarse, el spec queda completo, pero **no se construye**:
detente y avisa que está listo. Construir es la Puerta 3 (CLAUDE.md): Juan debe
pedir la implementación de forma explícita y manual; su "apruebo" a los
documentos no cuenta como esa orden.

**Durante la construcción** (el skill no construye, pero las reglas del
registro aplican a quien lo haga):

- En las tareas de `tasks.md` solo cambia el estado. El plan no se reescribe
  en silencio.
- Todo lo demás va a la sección "Registro de construcción", al final del
  mismo `tasks.md`, solo agregando entradas con fecha y número de tarea, lo
  más reciente arriba: decisión (con su porqué y la alternativa
  descartada), resultado de pruebas (tal cual, fallos incluidos), desvío del
  spec y cambio de tareas.
- Si aparece algo que el spec no cubre, se registra como desvío, se consulta
  con Juan y, si lo aprueba, se corrige `requirements.md` o `design.md`.

## Chequeo de calidad antes de cada puerta

Revisa tú mismo, sin mostrarle la lista a Juan:

- ¿Cada criterio es verificable por alguien que no escribió el spec?
- ¿Hay casos de error y de borde, no solo el camino feliz?
- ¿Algún requisito mezcla "qué" con "cómo"? Si menciona una tecnología,
  muévelo al diseño.
- En el diseño: ¿cada requisito está cubierto y cada pieza responde a un
  requisito?
- ¿Los ejemplos usan datos inventados?
- En las tareas: ¿cada requisito está en alguna tarea, cada tarea cita un
  requisito y cada "Hecha cuando" es observable?

## Cómo cerrar cada turno

Termina con la pregunta de aprobación, sola en su propio párrafo, para que
Juan sepa exactamente qué está aprobando. Ejemplo: "¿Apruebas los requisitos
en `docs/specs/2026-12-16-registro-de-gastos/requirements.md` para pasar al
diseño, o qué cambiarías?"
