---
name: verify-implementation
description: >-
  Loop autónomo de verificación E2E que se dispara cuando termina la
  implementación de un spec (todas las tareas de tasks.md en [x]). Orquesta:
  subagente task-verificator (una vez por tarea) -> skill plan-test-cases (e2e-test-plan.md con 3 casos) -> subagente
  generate-tests (scripts Playwright en e2e/) -> subagente healer (corre los
  tests y escribe e2e-test-report.md). Usa este skill SIEMPRE que Juan diga
  "verify-implementation", "verifica la implementación", "corre el loop e2e",
  "prueba el spec de punta a punta", o cuando se termine de construir la última
  tarea de un spec, aunque no diga "verify". No es para bugs sueltos ni para
  verificar una sola tarea suelta.
---

# Verify-implementation: loop E2E tras implementar un spec

Responde en español. Datos de ejemplo siempre; nunca datos financieros reales.

## Proceso

```
implement tasks -> verify-implementation -> task-verificator (x tarea) -> plan-test-cases -> generate-tests -> healer
       ^                                                                           |
       +---------------------------- (si el reporte pide cambiar código) ----------+
```

## Pasos

1. **Ubica el spec** (`docs/specs/YYYY-MM-DD-<feature>/`). Comprueba que
   `requirements.md` y `design.md` existan y que todas las tareas de `tasks.md`
   estén `[x]`. Si quedan `[ ]`, `[~]` o `[!]`, para y avisa: el loop no corre
   sobre una implementación incompleta.
2. **Precondiciones del entorno:** `npm run db:start` (Docker abierto) si el spec
   usa Supabase local, y `npm run build`/`npm run dev` según `playwright.config.ts`
   (el `webServer` ya levanta `npm run dev`). Si falta algo, dilo y para.
3. **Verificar tareas:** lanza el subagente `task-verificator` (Agent con
   `subagent_type: "task-verificator"`) UNA vez por cada tarea de `tasks.md`,
   pasándole la ruta del spec y el número (T1, T2...). Puedes lanzarlos en
   paralelo en un solo mensaje. Cada uno devuelve un veredicto (cumple / cumple
   parcial / no cumple) con evidencia y no edita nada. Si alguna tarea sale
   **no cumple**, para: entrega los veredictos a Juan y vuelve a build para esa
   tarea; no sigas al E2E sobre una implementación que ya falla sus propios
   criterios. **Cumple parcial** no bloquea, pero se anota en la entrega.
4. **Plan:** invoca el skill `plan-test-cases` con la ruta del spec. Produce
   `e2e-test-plan.md` en la carpeta del spec (3 casos: 1 happy path, 2 fallidos).
5. **Generar:** lanza el subagente `generate-tests` con la ruta del spec. Escribe
   los tests Playwright en `e2e/` a partir del plan.
6. **Sanar/probar:** lanza el subagente `healer` con la ruta del spec. Corre los
   tests y escribe solo `e2e-test-report.md`; NO modifica tests ni código.
7. **Decide con el reporte** (`e2e-test-report.md`), por cada caso:
   - **Pasa:** nada que hacer.
   - **Cambiar el test** (selector, texto, espera mal): vuelve al paso 5 con la
     nota del reporte para que `generate-tests` lo corrija.
   - **Cambiar el código** (el comportamiento incumple el spec): vuelve a
     implementar esa corrección (flujo normal de build, con visto bueno de Juan
     si el spec no la cubre) y repite desde el paso 3.
   - **Hueco del spec:** para y consulta a Juan; no lo decidas en silencio.
8. **Tope:** máximo 3 vueltas del loop. Si aún hay fallos, para y entrega el
   reporte tal cual, sin esconder fallos.

## Entrega

Resumen corto: veredictos de task-verificator por tarea, casos pasados/fallidos por vuelta, qué se cambió (tests vs
código) y la ruta de `e2e-test-plan.md` y `e2e-test-report.md`. Cierra
preguntando a Juan si da por buena la verificación para pasar a deploy, en un
párrafo propio. Nunca declares el spec verificado tú solo.
