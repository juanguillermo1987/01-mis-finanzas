---
name: planning-tasks
description: >-
  Planea y afina el tasks.md de un spec (docs/specs/YYYY-MM-DD-<feature>/) a
  partir de requirements.md y design.md aprobados, coordinando subagentes
  `planner` hasta que el plan quede consensuado y 100% iterado: si el spec
  aún no tiene tareas lanza un solo planner para la estimación inicial; si ya
  hay tareas lanza un planner por tarea y repite rondas hasta que todas estén
  listas, el plan cubra todos los requisitos y no sobre nada. Usa este skill
  SIEMPRE que Juan diga "planea las tareas", "planning-tasks", "crea el
  tasks.md", "itera las tareas", "revisa el plan del spec", "divide el diseño
  en tareas", "afina las tareas", o cuando el diseño esté aprobado y falte o
  se quiera pulir la lista de tareas, aunque no diga la palabra "planning".
  No es para escribir requirements.md ni design.md (eso es /specify) ni para
  construir las tareas.
---

# Planning-tasks: del diseño aprobado a un tasks.md iterado

Este skill toma `requirements.md` y `design.md` aprobados y deja `tasks.md`
iterado hasta que cada tarea esté lista y el plan completo sea coherente. No
escribe las tareas él mismo: coordina al subagente `planner`
(`.claude/agents/planner.md`), que es el dueño de `tasks.md` y trabaja
**una sola tarea por llamado**. Tu papel es repartir el trabajo, juntar lo que
reporta cada planner y decidir si hace falta otra ronda.

Responde en español. Los datos de ejemplo en tareas y pruebas son siempre
inventados, nunca financieros reales de Juan.

## 1. Preparar

1. Ubica la carpeta del spec (la que dé Juan o con Glob en `docs/specs/`). Si
   hay varias y no es obvio cuál, pregunta.
2. Verifica que `requirements.md` y `design.md` existan y que `design.md`
   esté aprobado (campo Estado). Si no lo está, para y avisa: planear sobre un
   diseño sin aprobar obliga a rehacer tareas después. Si faltan los
   requisitos o el diseño, el camino es `/specify`, no este skill.
3. Mira si `tasks.md` existe y cuenta sus tareas (líneas `- [ ] **T…`,
   `[~]`, `[x]`, `[!]`). Eso decide el modo.

## 2. Elegir el modo

**Modo A: no hay `tasks.md` o no tiene tareas.** Lanza **un solo** planner con
la instrucción de crear el `tasks.md` (estimación inicial, lista entera). Un
solo agente porque en este punto el plan es una sola pieza: partir el diseño
en tareas, ordenarlas y cubrir todos los requisitos requiere ver el conjunto, y
varios agentes a la vez producirían listas solapadas con números
chocando. Al terminar, pasa al Modo B para iterar: el planner único ya hizo sus
pasadas, pero una revisión tarea por tarea con ojos nuevos es justo lo que
detecta lo que el autor del plan ya no ve.

**Modo B: ya hay tareas.** Lanza **un planner por tarea** pendiente o
bloqueada (`[ ]` y `[!]`). Las `[x]` y `[~]` no se tocan: ya están hechas o en
curso (el planner tiene prohibido reescribirlas). Si Juan pide revisar una
tarea concreta, lanza solo ese planner.

## 3. Cómo lanzar los planners

Lánzalos con la herramienta Agent y `subagent_type: "planner"`. En el Modo B,
**todos en el mismo turno** (en paralelo), y cada prompt es autosuficiente
porque el planner no ve esta conversación:

```
Spec: docs/specs/<carpeta>/
Tarea en foco: T4
Modo de ronda: paralelo.
Reglas de esta ronda (hay otros planners editando tasks.md a la vez):
- Edita SOLO el bloque de T4 y solo con ediciones pequeñas (relee el archivo
  justo antes de editar).
- NO toques Resumen, Cobertura, "Decisiones pendientes que bloquean tareas"
  ni "Registro de construcción", ni otras tareas.
- NO partas, fusiones, borres ni crees tareas. Si hace falta algo así,
  propónlo en tu respuesta (qué, por qué, y las tareas que tocaría).
- Devuelve el veredicto, los cambios hechos y las propuestas estructurales.
```

En modo secuencial (registro, propuestas estructurales, cierre) el prompt es
el mismo pero sin las restricciones: di que eres el único editor de ese
momento y qué cambio concreto debe hacer o qué debe comprobar.

Por qué las reglas: varios planners escribiendo el mismo archivo a la vez se
pisan, y dos que partan tareas a la vez elegirían el mismo "siguiente número
libre". Lo que cambia la estructura del plan se hace después, de a uno.

## 4. Consolidar cada ronda

Cuando vuelvan todos los planners:

1. Junta sus veredictos (`Lista`, `Lista con cambios`, `Bloqueada`,
   `Necesita decisión de Juan`) y sus propuestas estructurales y hallazgos.
2. **Deja constancia de los cambios de la ronda.** En la ronda paralela los
   planners no pueden escribir en el registro, y varios lo piden (cambio de
   dependencia, pruebas reescritas). Lanza un planner secuencial con la lista
   de cambios que cada uno reportó para que agregue las entradas
   `Cambio de tareas`, una por cambio de plan. Los retoques de redacción que
   no cambian el plan no llevan entrada.
3. **Revisa los hallazgos que apuntan a otras tareas.** Antes de abrir una
   ronda por ellos, contrástalos con el registro de `tasks.md`: a veces ya
   hay una decisión de Juan que los resuelve. Si el hallazgo es real, esa
   tarea entra a la ronda siguiente.
4. **Aplica las propuestas estructurales de a una**, en orden, lanzando un
   planner por propuesta en modo secuencial (sin las restricciones de la ronda
   paralela). Él actualiza Resumen, dependencias, Cobertura y deja la entrada
   `Cambio de tareas` en el registro. Si dos propuestas se contradicen (dos
   planners quieren absorber la misma tarea, o una descarta lo que otra
   depende), no elijas en silencio: llévaselo a Juan.
5. Lanza un planner en modo secuencial para **cerrar la lista completa** (su
   "tarea en foco" es el cierre del plan, no una tarea concreta). Hazlo al
   final de toda ronda que cambió dependencias o estructura, y siempre una vez
   más al terminar la última ronda: es la comprobación del plan entero, que
   ningún planner por tarea ve. Revisa: Cobertura al día (todo requisito, incluidos los NF, en alguna tarea), sin
   ciclos de dependencias, fases en orden lógico, decisiones pendientes
   reflejadas en las tareas `[!]`, Resumen exacto.
6. Todo lo que sea hueco o contradicción de `requirements.md` o `design.md`
   no se arregla aquí: esos archivos no se editan en este skill. Se anota
   para Juan.

## 5. Cuándo hay otra ronda

Haz otra ronda sobre las tareas que **cambiaron o nacieron** en esta ronda (no
sobre las que ya salieron `Lista` sin cambios). Termina cuando una ronda
completa devuelve todo `Lista` sin cambios y el cierre de la lista pasa, que
es lo que significa "100% iterado". Un retoque de formato o de redacción que
no cambia el contenido de la tarea no cuenta como cambio: si no lo ignoras, los
planners siempre encuentran algo que pulir y la iteración no termina. Máximo
**3 rondas**: si algo sigue sin cumplirse, repórtalo en vez de forzarlo, porque normalmente indica una
decisión que le toca a Juan y no más trabajo del planner.

Las tareas `Bloqueada` o `Necesita decisión de Juan` no impiden cerrar: quedan
`[!]` con su decisión listada, y cuentan como iteradas una vez que su bloqueo
está bien documentado.

## 6. Entrega a Juan

Un `tasks.md` recién creado queda en Estado `Borrador`. Si ya existía y estaba
`Aprobado`, no cambies el Estado tú: si el plan cambió en algo más que
redacción, dile a Juan que lo apruebe de nuevo. La aprobación del plan es suya,
nunca la marques tú. Presenta un resumen corto, sin pegar el
archivo:

- Modo usado y número de rondas.
- Cantidad de tareas, fases y cuántas quedaron `[!]`.
- Cambios de plan (partidas, nuevas, descartadas) con su porqué.
- Cobertura: confirmación de que todos los requisitos están en alguna tarea.
- Decisiones o huecos del spec que necesitan a Juan.
- Ruta de `tasks.md`.

Este skill ya no es parte del flujo principal de `/specify` (ahí `spec-planner`
escribe `design.md` y `tasks.md`). Se usa directo, cuando Juan quiere afinar un
`tasks.md` existente: haz tú la pregunta de aprobación. Tras la aprobación, el
siguiente paso del flujo es construir. Cierra con la pregunta de aprobación, sola en su propio párrafo. Ejemplo:
"¿Apruebas el plan de tareas en `docs/specs/2026-12-16-registro-de-gastos/tasks.md`
para pasar a construir, o qué cambiarías?"

## Qué no hacer

- No construyas tareas ni cambies `[x]`/`[~]`.
- No edites `requirements.md` ni `design.md`.
- No lances planners por tareas hechas ni en curso.
- No inventes comandos ni estructura que el proyecto no tenga: el planner ya
  verifica el estado real; si reporta un choque, trátalo como hallazgo.
