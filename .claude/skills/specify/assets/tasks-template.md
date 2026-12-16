# Tareas: [Nombre de la feature]

> Estado: Borrador | Aprobado | En construcción | Completo
> Fecha: AAAA-MM-DD
> Requisitos: `docs/specs/YYYY-MM-DD-[feature]/requirements.md`
> Diseño: `docs/specs/YYYY-MM-DD-[feature]/design.md`
> Log de decisiones: `docs/specs/YYYY-MM-DD-[feature]/log.md`

## Resumen

[2-3 líneas: en cuántas tareas se divide la construcción y en qué orden
grueso (por ejemplo: datos, reglas, pantallas).]

## Cómo leer este archivo

Estados: `[ ]` pendiente · `[~]` en curso · `[x]` hecha · `[!]` bloqueada.

Este archivo es el plan: qué se construye, en qué orden y cuándo está lista
cada tarea. Lo que pasa mientras se construye (decisiones, desvíos del spec,
resultado de las pruebas) se anota en `log.md`, citando el número de tarea.
Durante la construcción solo cambia el estado de las tareas; si el plan
cambia (una tarea nueva, partida o descartada), se anota el motivo en el log.

## Tareas

### Fase 1: [Nombre de la fase]

- [ ] **T1. [Verbo + resultado verificable]**
  - **Cubre:** R1.1, R1.2
  - **Diseño:** [componente o interfaz de `design.md`]
  - **Depende de:** ninguna
  - **Hecha cuando:** [pruebas que deben pasar, una por criterio EARS cubierto,
    con datos inventados]

- [ ] **T2. [Verbo + resultado verificable]**
  - **Cubre:** R1.3
  - **Diseño:** [componente o interfaz]
  - **Depende de:** T1
  - **Hecha cuando:** [pruebas que deben pasar]

### Fase 2: [Nombre de la fase]

- [ ] **T3. [Verbo + resultado verificable]**
  - **Cubre:** R2
  - **Diseño:** [componente o interfaz]
  - **Depende de:** T1
  - **Hecha cuando:** [pruebas que deben pasar]

## Decisiones pendientes que bloquean tareas

> Se heredan de "Decisiones pendientes" de `design.md`. Una tarea que dependa
> de una de ellas queda `[!]` hasta que Juan la resuelva.

- [Decisión pendiente] → bloquea: T_

## Cobertura

| Requisito | Tareas |
|-----------|--------|
| R1 | T1, T2 |

<!--
Guía de redacción (borra este bloque al llenar):
- Una tarea = un resultado que se puede verificar y que quepa en una sesión.
  Si lleva "y", probablemente son dos.
- Cada tarea cita al menos un requisito. Cada requisito aparece en al menos
  una tarea. Si no, falta una tarea o sobra una.
- Las pruebas van dentro de la tarea que construyen ("Hecha cuando"), no
  como una fase aparte al final.
- "Hecha cuando" es observable, sin "rápido" ni "adecuado".
- Aquí no se escriben decisiones ni resultados: van en log.md.
-->
