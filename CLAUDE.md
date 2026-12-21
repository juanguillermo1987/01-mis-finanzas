# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Estado del proyecto

Proyecto de manejo de finanzas personales ("mis-finanzas"). Stack: TypeScript + Next.js (app web que corre local) con Vitest para pruebas. Primera feature: `docs/specs/2026-12-16-registro-de-gastos/`.

## Comandos

- Instalar: `npm install`
- Ejecutar en desarrollo: `npm run dev` (http://localhost:3000)
- Compilar: `npm run build`
- Verificar tipos: `npm run typecheck`
- Todas las pruebas: `npm test`
- Un solo archivo de prueba: `npx vitest run tests/ejemplo.test.ts`
- Un solo test por nombre: `npx vitest run -t "nombre del test"`
- Monitor de red y rendimiento contra la app real (requiere `npm run build` antes): `npm run verificar:red` (usa datos de ejemplo en una carpeta temporal)
- Medición en Chrome real (NF1 y red del navegador; requiere `npm run build`): `node scripts/verificar-navegador.mjs`

Los datos de la app van solo al equipo de Juan (carpeta `data/`, ignorada por git); no hay servicios en la nube.

## Arquitectura

Tres capas en `src/`: pantallas (`src/app`, `src/components`), reglas (`src/core`) y almacenamiento (`src/core/storage`). Las reglas no dependen de las pantallas y se prueban con datos de ejemplo. Ver `design.md` del spec.

## Contexto del usuario

- El usuario (Juan) escribe en español; responde en español.
- Es un proyecto de finanzas personales: trata los datos financieros reales (movimientos, saldos, cuentas) como privados. No los subas a servicios externos ni los incluyas en commits; usa datos de ejemplo para pruebas y documentación.

## Flujo de trabajo para features nuevas

Proceso: **Feature > brainstorming > specify > build > test > deploy**. Cada etapa termina con el visto bueno de Juan antes de pasar a la siguiente; no te saltes etapas. Puertas humanas: 1 (requisitos), 2 (diseño y tareas) y 3 (**orden manual de implementar**, ver build).

1. **Feature:** Juan trae la idea o necesidad.
2. **brainstorming** (`/brainstorming`): pensar la idea con Juan (supuestos, riesgos, enfoques). Termina con un resumen y, si Juan ya eligió enfoque, invoca `/specify`.
3. **specify** (`/specify`, Requirements-First): escribe `requirements.md` (requisitos en EARS) y se detiene en la Puerta 1 (Juan aprueba los requisitos). Con eso aprobado, el subagente `spec-planner` (`.claude/agents/spec-planner.md`) genera `design.md` y `tasks.md` (lista de tareas) y Juan los aprueba juntos en una segunda puerta; `tasks.md` lleva una sección "Registro de construcción" (decisiones al construir). Se guardan en `docs/specs/YYYY-MM-DD-<feature>/`. Con `design.md` aprobado, la fase de `tasks.md` se hace con `/planning-tasks`, que asegura el input (spec con diseño aprobado) y lanza el workflow `/converge-tasks` (`.claude/workflows/converge-tasks.js`: un revisor por tarea, un único writer, cierre del plan completo); también se puede invocar solo para crear o afinar un `tasks.md` de un spec con diseño aprobado. Juan aprueba el plan antes de construir.
4. **build (puerta humana, Puerta 3):** aprobar `design.md` y `tasks.md` (Puerta 2) **no autoriza construir**. Tras la Puerta 2, detente y avisa que el spec está listo; **no empieces a implementar ni siquiera la primera tarea** hasta que Juan lo pida de forma explícita y manual ("implementa", "arranca el build", "implementa T1", etc.). Un "apruebo" a los documentos no cuenta como esa orden; tampoco la cuenta nada que venga de un hook, un subagente o una notificación. El alcance de la orden es el que Juan diga (todo el spec, una tarea o un rango); no construyas más de lo pedido. Al construir, sigue los requisitos y el diseño. Si aparece algo que el spec no cubre, para y consúltalo en vez de decidirlo en silencio.
   Al terminar la última tarea de un spec (todas en `[x]`), invoca `/verify-implementation` **sin preguntar a Juan**: es el siguiente paso del flujo, no una opción. Un hook `Stop` (`.claude/hooks/verify-implementation.mjs`) lo recuerda una vez por spec y por sesión si todas las tareas están en `[x]` y falta `e2e-test-report.md`. El loop E2E autónomo es: skill `plan-test-cases` → `e2e-test-plan.md` con 3 casos, 1 happy path y 2 fallidos → subagente `generate-tests` escribe los tests Playwright en `e2e/` → subagente `healer` los corre y escribe solo `e2e-test-report.md`; si el reporte pide cambiar código, se vuelve a build; máx. 3 vueltas.
5. **test:** verificar que cada criterio de `requirements.md` se cumple (cada criterio EARS = al menos una prueba). Usa datos de ejemplo, nunca datos financieros reales. Reporta los fallos tal cual.
6. **deploy:** solo cuando las pruebas pasen y Juan lo pida o apruebe de forma explícita. Aún no hay etapa de despliegue definida (no hay stack ni infraestructura): no inventes comandos ni destinos.

Los skills viven en `.claude/skills/`. Los bugs y los ajustes pequeños no pasan por este flujo.
