# Tareas: [Nombre de la feature]

> Estado: Borrador | Aprobado | En construcción | Completo
> Fecha: AAAA-MM-DD
> Requisitos: `docs/specs/YYYY-MM-DD-[feature]/requirements.md`
> Diseño: `docs/specs/YYYY-MM-DD-[feature]/design.md`

## Resumen

[2-3 líneas: en cuántas tareas se divide la construcción y en qué orden
grueso (por ejemplo: datos, reglas, pantallas).]

## Cómo leer este archivo

Estados: `[ ]` pendiente · `[~]` en curso · `[x]` hecha · `[!]` bloqueada.

Este archivo tiene dos partes: el plan (las tareas, arriba) y el registro de
construcción (al final). Durante la construcción, en el plan solo cambia el
estado de las tareas; si el plan cambia (una tarea nueva, partida o
descartada), se anota el motivo en el registro. Lo que pasa mientras se
construye (decisiones, desvíos del spec, resultado de las pruebas) va solo en
el registro, citando el número de tarea.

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

## Registro de construcción

> Se llena al construir; al crear el spec queda vacío. Solo se agregan
> entradas, nunca se editan ni se borran. Lo más reciente va arriba.

<!--
Plantillas de entrada (borra este bloque al llenar el registro):

### AAAA-MM-DD · T1 · Decisión

- **Qué se decidió:** [una frase]
- **Por qué:** [motivo]
- **Descartado:** [alternativa y por qué no]
- **Impacto en el spec:** ninguno | [R_ o parte del diseño que hay que corregir]

### AAAA-MM-DD · T1 · Resultado de pruebas

- **Pruebas ejecutadas:** [cuáles, con qué datos inventados]
- **Resultado:** [pasaron / fallaron, tal cual, con el detalle del fallo]
- **Estado de la tarea:** [x] hecha | sigue en curso

### AAAA-MM-DD · T2 · Desvío del spec

> Algo que apareció al construir y el spec no cubría. No se decide en
> silencio: se consulta con Juan.

- **Qué apareció:** [situación no cubierta]
- **Opciones:** [A y B, con una línea de pros y contras]
- **Resolución de Juan:** pendiente | [decisión]
- **Spec corregido:** no aplica | `requirements.md` / `design.md` (qué cambió)

### AAAA-MM-DD · Plan · Cambio de tareas

- **Qué cambió:** [tarea nueva, partida, descartada o reordenada]
- **Por qué:** [motivo]

Tipos de entrada: Decisión · Resultado de pruebas · Desvío del spec · Cambio
de tareas. Registra el porqué, no solo el qué; resultados de pruebas tal cual,
sin suavizar los fallos; datos de ejemplo inventados.
-->

<!--
Guía de redacción (borra este bloque al llenar):
- Una tarea = un resultado que se puede verificar y que quepa en una sesión.
  Si lleva "y", probablemente son dos.
- Cada tarea cita al menos un requisito. Cada requisito aparece en al menos
  una tarea. Si no, falta una tarea o sobra una.
- Las pruebas van dentro de la tarea que construyen ("Hecha cuando"), no
  como una fase aparte al final.
- "Hecha cuando" es observable, sin "rápido" ni "adecuado".
- En el plan (arriba) no se escriben decisiones ni resultados: van en el
  registro de construcción, al final.
-->
