---
name: planning-tasks
description: >-
  Lanza el workflow `converge-tasks` sobre un spec (docs/specs/YYYY-MM-DD-<feature>/)
  para crear o afinar su tasks.md a partir de requirements.md y design.md
  aprobados. El skill solo explica el proceso, asegura el input del workflow
  (la ruta del spec, con diseño aprobado) y lo lanza; el trabajo lo hace el
  workflow. Usa este skill SIEMPRE que Juan diga "planea las tareas",
  "planning-tasks", "crea el tasks.md", "itera las tareas", "revisa el plan
  del spec", "divide el diseño en tareas", "afina las tareas", o cuando el
  diseño esté aprobado y falte o se quiera pulir la lista de tareas, aunque no
  diga la palabra "planning". No es para escribir requirements.md ni design.md
  (eso es /specify) ni para construir las tareas.
---

# Planning-tasks: lanzar el workflow de planeación

Este skill no planea nada por sí mismo. Su trabajo es **asegurar el input** y
**lanzar el workflow** `converge-tasks` (`.claude/workflows/converge-tasks.js`).
Responde en español.

## Qué hace el workflow

Sobre un spec con `design.md` aprobado:

1. Lee el estado del spec. Si `design.md` no está aprobado, se detiene.
2. Si no hay `tasks.md`, un agente lo crea desde cero (estimación inicial).
3. Un revisor por tarea pendiente o bloqueada (`[ ]`, `[!]`), en paralelo,
   evalúa su tarea y solo **propone**; ninguno escribe.
4. Se juntan las propuestas y se detectan contradicciones. Un único writer
   aplica todo en `tasks.md`, sin choques entre editores.
5. Un cierre revisa el plan entero: cobertura de requisitos (incluidos los NF),
   ciclos de dependencias, fases en orden y decisiones `[!]` documentadas.
6. Repite sobre lo que cambió o nació, hasta 3 rondas, y una auditoría de git
   comprueba que solo cambió `tasks.md`.

Las tareas hechas (`[x]`) y en curso (`[~]`) no se tocan. `requirements.md` y
`design.md` nunca se editan, y `tasks.md` queda en `Borrador`: aprobarlo es de
Juan.

## Qué haces tú

1. **Ubica el spec.** Usa la carpeta que dé Juan o búscala en `docs/specs/`. Si
   hay varias y no es obvio cuál, pregunta.
2. **Asegura el input.** Comprueba que existan `requirements.md` y
   `design.md` y que `design.md` diga `Estado: Aprobado`. Si faltan los
   requisitos o el diseño, el camino es `/specify`. Si el diseño no está
   aprobado, para y avísalo: el workflow se negaría igual.
3. **Lanza el workflow** con la ruta del spec:
   `/converge-tasks docs/specs/YYYY-MM-DD-<feature>`
   (opcional: `{"spec": "<ruta>", "maxRounds": 2}`). Si el comando no está
   disponible en esta sesión, dilo; no reproduzcas el proceso a mano sin que
   Juan lo pida.
4. **Entrega el reporte** del workflow, corto, sin pegar `tasks.md`:
   rondas y si convergió, cantidad de tareas y cuántas quedaron `[!]`, cambios
   de plan (partidas, nuevas, descartadas), decisiones o huecos del spec que
   necesitan a Juan, y la ruta de `tasks.md`.

## Cierre

El plan queda en `Borrador`. Cierra con la pregunta de aprobación, sola en su
propio párrafo. Ejemplo: "¿Apruebas el plan de tareas en
`docs/specs/2026-12-16-registro-de-gastos/tasks.md` para pasar a construir, o
qué cambiarías?" Nunca marques el plan como aprobado tú.
