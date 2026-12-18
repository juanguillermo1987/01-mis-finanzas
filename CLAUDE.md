# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Estado del proyecto

Proyecto de manejo de finanzas personales ("mis-finanzas"). Al crear este archivo el repositorio estaba vacío: no hay código, stack definido, ni sistema de control de versiones (no es un repo git todavía). El stack y la arquitectura se están definiendo.

**Cuando se defina el stack, actualiza este archivo** con:
- Comandos de instalación, ejecución, lint y tests (incluido cómo correr un solo test).
- La arquitectura general (capas, modelo de datos, flujo de datos) que requiera leer varios archivos para entenderse.

No inventes comandos ni estructura que no existan en el repo.

## Contexto del usuario

- El usuario (Juan) escribe en español; responde en español.
- Es un proyecto de finanzas personales: trata los datos financieros reales (movimientos, saldos, cuentas) como privados. No los subas a servicios externos ni los incluyas en commits; usa datos de ejemplo para pruebas y documentación.

## Flujo de trabajo para features nuevas

Proceso: **Feature > brainstorming > specify > build > test > deploy**. Cada etapa termina con el visto bueno de Juan antes de pasar a la siguiente; no te saltes etapas.

1. **Feature:** Juan trae la idea o necesidad.
2. **brainstorming** (`/brainstorming`): pensar la idea con Juan (supuestos, riesgos, enfoques). Termina con un resumen y, si Juan ya eligió enfoque, invoca `/specify`.
3. **specify** (`/specify`, Requirements-First): escribe `requirements.md` (requisitos en EARS) y se detiene en la Puerta 1 (Juan aprueba los requisitos). Con eso aprobado, el subagente `spec-planner` (`.claude/agents/spec-planner.md`) genera `design.md` y `tasks.md` (lista de tareas) y Juan los aprueba juntos en una segunda puerta; `tasks.md` lleva una sección "Registro de construcción" (decisiones al construir). Se guardan en `docs/specs/YYYY-MM-DD-<feature>/`. Con `design.md` aprobado, la fase de `tasks.md` se hace con `/planning-tasks`, que asegura el input (spec con diseño aprobado) y lanza el workflow `/converge-tasks` (`.claude/workflows/converge-tasks.js`: un revisor por tarea, un único writer, cierre del plan completo); también se puede invocar solo para crear o afinar un `tasks.md` de un spec con diseño aprobado. Juan aprueba el plan antes de construir.
4. **build:** construir solo cuando Juan haya aprobado `design.md` y `tasks.md` (Puerta 2), siguiendo los requisitos y el diseño. Si aparece algo que el spec no cubre, para y consúltalo en vez de decidirlo en silencio.
5. **test:** verificar que cada criterio de `requirements.md` se cumple (cada criterio EARS = al menos una prueba). Usa datos de ejemplo, nunca datos financieros reales. Reporta los fallos tal cual.
6. **deploy:** solo cuando las pruebas pasen y Juan lo pida o apruebe de forma explícita. Aún no hay etapa de despliegue definida (no hay stack ni infraestructura): no inventes comandos ni destinos.

Los skills viven en `.claude/skills/`. Los bugs y los ajustes pequeños no pasan por este flujo.
