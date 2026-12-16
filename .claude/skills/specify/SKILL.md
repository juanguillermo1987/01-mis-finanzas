---
name: specify
description: >-
  Crea el spec de una feature con el enfoque Requirements-First (estilo Kiro):
  primero requirements.md (requisitos en notación EARS) y, solo cuando Juan lo
  aprueba, design.md (arquitectura, flujo de datos, interfaces, modelos de
  datos, manejo de errores y estrategia de pruebas). Cada fase termina con una
  puerta de aprobación. Usa este skill SIEMPRE que Juan diga "specify", "haz el
  spec de...", "escribe los requisitos de...", "quiero especificar esta
  feature", "hagamos requirements y design", "requirements-first", o cuando
  quiera construir una funcionalidad nueva de más de una sesión y necesite
  dejar por escrito qué debe hacer y cómo se va a construir, aunque no diga la
  palabra "spec". No es para bugs ni para ajustes pequeños.
---

# Specify: Requirements-First

Este skill convierte una idea de feature en dos documentos que se aprueban
por separado y en orden:

1. `requirements.md`: **qué** debe hacer el sistema (comportamiento).
2. `design.md`: **cómo** se va a construir (técnico).

El orden importa: el diseño se deriva de los requisitos aprobados. Si se
diseña antes de acordar el comportamiento, el diseño termina decidiendo
qué hace la feature sin que nadie lo haya decidido. Por eso hay una puerta
de aprobación entre fases y no se avanza sin un "sí" explícito de Juan.

Alcance actual: solo requirements y design. Todavía no se genera la lista de
tareas; si Juan la pide, dile que esa fase aún no existe en este skill y
ofrece mejorarlo después.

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

`docs/specs/YYYY-MM-DD-<feature>/requirements.md` y
`docs/specs/YYYY-MM-DD-<feature>/design.md`, desde la raíz del proyecto.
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

### Fase 2: design.md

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

**Puerta 2.** Presenta un resumen del diseño, indica la ruta y pregunta si
lo aprueba. Al aprobarse, el spec queda completo. Recuerda que la fase de
tareas todavía no está en este skill.

## Chequeo de calidad antes de cada puerta

Revisa tú mismo, sin mostrarle la lista a Juan:

- ¿Cada criterio es verificable por alguien que no escribió el spec?
- ¿Hay casos de error y de borde, no solo el camino feliz?
- ¿Algún requisito mezcla "qué" con "cómo"? Si menciona una tecnología,
  muévelo al diseño.
- En el diseño: ¿cada requisito está cubierto y cada pieza responde a un
  requisito?
- ¿Los ejemplos usan datos inventados?

## Cómo cerrar cada turno

Termina con la pregunta de aprobación, sola en su propio párrafo, para que
Juan sepa exactamente qué está aprobando. Ejemplo: "¿Apruebas los requisitos
en `docs/specs/2026-12-16-registro-de-gastos/requirements.md` para pasar al diseño, o qué
cambiarías?"
