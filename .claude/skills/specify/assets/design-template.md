# Diseño: [Nombre de la feature]

> Estado: Borrador | Aprobado
> Fecha: AAAA-MM-DD
> Requisitos: `docs/specs/YYYY-MM-DD-[feature]/requirements.md`

## Resumen

[3-5 líneas: el enfoque elegido en lenguaje claro y los requisitos que
cubre.]

## Decisiones pendientes

> Lo que depende de algo que aún no se ha decidido (stack, base de datos,
> librerías). No se decide en silencio.

- [Decisión pendiente y qué la bloquea]

## Architecture

[Cómo se organiza la solución: componentes principales y qué responsabilidad
tiene cada uno. Cita los requisitos que cubre cada pieza (R1, R2.3...).]

```mermaid
flowchart LR
    A[Componente A] --> B[Componente B]
    B --> C[(Almacenamiento)]
```

| Componente | Responsabilidad | Requisitos |
|------------|-----------------|------------|
| [Nombre]   | [Qué hace]      | R1, R2     |

**Decisiones de diseño**

- **[Decisión]:** [Por qué se eligió]. Alternativa descartada: [cuál y por
  qué].

## Data Flow

[Cómo se mueve la información en los escenarios principales, paso a paso.]

```mermaid
sequenceDiagram
    actor U as Usuario
    participant A as Componente A
    participant B as Componente B
    U->>A: [Acción]
    A->>B: [Llamada]
    B-->>A: [Respuesta]
    A-->>U: [Resultado]
```

## Interfaces

[Los puntos de contacto entre piezas, o con el usuario: funciones públicas,
endpoints, pantallas o comandos. Entradas, salidas y errores posibles.]

### [Nombre de la interfaz]

- **Entrada:** [campos y tipos]
- **Salida:** [campos y tipos]
- **Errores:** [qué puede fallar]
- **Requisitos:** R1.1, R1.2

## Data Models

[Entidades, sus campos y cómo se relacionan. Incluye reglas de validación
y restricciones. Usa solo datos de ejemplo inventados.]

| Entidad | Campo | Tipo | Reglas |
|---------|-------|------|--------|
| [Nombre] | [campo] | [tipo] | [obligatorio, único, rango...] |

Ejemplo (datos inventados):

```json
{ "id": "ejemplo-001", "monto": 25000, "categoria": "mercado" }
```

## Error Handling

[Qué errores pueden pasar y qué hace el sistema en cada caso. Debe cubrir
los criterios de error de los requisitos.]

| Situación | Comportamiento | Mensaje al usuario | Requisito |
|-----------|----------------|--------------------|-----------|
| [Dato inválido] | [Rechaza, no guarda] | [Texto claro] | R1.2 |

## Unit Testing Strategy

[Cómo se va a verificar que el diseño cumple los requisitos.]

- **Qué se prueba:** [unidades o comportamientos clave]
- **Casos por requisito:** cada criterio EARS se convierte en al menos un
  caso de prueba.
- **Datos de prueba:** siempre inventados, nunca reales.

| Requisito | Caso de prueba | Resultado esperado |
|-----------|----------------|--------------------|
| R1.1 | [Escenario] | [Resultado] |

## Trazabilidad

| Requisito | Cubierto por |
|-----------|--------------|
| R1 | [Componente / interfaz] |

<!--
Guía de redacción (borra este bloque al llenar):
- Cada decisión se rastrea a un requisito. Si una pieza no responde a
  ninguno, sobra o falta un requisito.
- Si un diagrama no aporta, quítalo.
- No inventes stack: si no está definido, va en "Decisiones pendientes".
- Explica en una frase la jerga técnica que aparezca.
-->
