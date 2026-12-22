---
name: plan-test-cases
description: >-
  Genera el plan de pruebas E2E de un spec: lee requirements.md y design.md y
  escribe docs/specs/<spec>/e2e-test-plan.md con exactamente 3 casos (1 happy
  path y 2 fallidos). Úsalo cuando verify-implementation lo pida o cuando Juan
  diga "plan de tests", "plan-test-cases", "casos de prueba e2e". No genera
  código de tests (eso es el subagente generate-tests).
---

# Plan-test-cases

Responde en español. Solo datos de ejemplo inventados.

## Pasos

1. Lee `requirements.md` (criterios EARS) y `design.md` (pantallas, flujos,
   errores) del spec indicado, y el estado de `tasks.md`.
2. Elige **3 casos** que valgan la pena por riesgo y valor, sin repetir:
   - **1 happy path:** el flujo principal del spec de punta a punta.
   - **2 fallidos:** los dos errores/validaciones de mayor riesgo del spec
     (entrada inválida, permiso/sesión, estado vacío...). Deben fallar *de la
     forma que el spec define* (mensaje, bloqueo), no romperse.
3. Escribe `docs/specs/<spec>/e2e-test-plan.md`:

```
# Plan de pruebas E2E: <feature>
Spec: <ruta> · Fecha: <hoy>

## Precondiciones
(usuario de ejemplo, base de datos, datos semilla; correo único por corrida)

## Caso 1 - Happy path: <título>
- Cubre: <ids de requisitos>
- Pasos: 1... 2...
- Resultado esperado: <observable, con el texto exacto del spec>

## Caso 2 - Fallido: <título>
(mismo formato)

## Caso 3 - Fallido: <título>
(mismo formato)
```

4. Cada caso cita los requisitos EARS que cubre y un resultado observable
   (texto en pantalla, URL, elemento visible). Nada vago como "funciona bien".
5. Si el spec no define el resultado de un caso, anótalo como **hueco del spec**
   en el plan; no inventes el comportamiento.

No edites `requirements.md`, `design.md` ni `tasks.md`. Termina con la ruta del
plan y los 3 títulos.
