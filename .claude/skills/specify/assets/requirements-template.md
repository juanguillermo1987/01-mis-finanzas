# Requisitos: [Nombre de la feature]

> Estado: Borrador | Aprobado
> Fecha: AAAA-MM-DD

## Introducción

[2-4 líneas: qué es la feature, qué problema resuelve y para quién. Lenguaje
claro, sin jerga técnica.]

## Alcance

**Incluye:**
- [Qué sí cubre esta feature]

**No incluye (por ahora):**
- [Qué queda fuera a propósito]

## Supuestos

> Cosas que se asumieron al redactar. Corrígelas si alguna está mal.

- [Supuesto 1]

## Glosario

> Solo términos que puedan confundirse. Borra la sección si no hace falta.

- **[Término]**: [Definición en una línea]

## Requisitos

### R1. [Título corto del requisito]

**Historia de usuario:** Como [tipo de usuario], quiero [acción o capacidad],
para [beneficio].

**Criterios de aceptación**

1. R1.1 WHEN [condición o evento]
   THE SYSTEM SHALL [comportamiento esperado]
2. R1.2 WHEN [condición de error o caso borde]
   THE SYSTEM SHALL [comportamiento esperado]

### R2. [Título corto del requisito]

**Historia de usuario:** Como [tipo de usuario], quiero [acción o capacidad],
para [beneficio].

**Criterios de aceptación**

1. R2.1 WHEN [condición o evento]
   THE SYSTEM SHALL [comportamiento esperado]

## Requisitos no funcionales

> Opcional. Solo los que importan de verdad y se pueden medir.

- **NF1.** WHEN [condición] THE SYSTEM SHALL [comportamiento medible, p. ej.
  con un tiempo o un límite].

## Preguntas abiertas

- [Duda que sigue sin respuesta y afecta los requisitos]

<!--
Guía de redacción (borra este bloque al llenar):
- Un criterio = un comportamiento verificable.
- Evita palabras vagas ("rápido", "fácil") sin un hecho o número al lado.
- Cubre datos inválidos, vacío, duplicados y errores, no solo el camino feliz.
- Nada de tecnologías aquí; eso va en design.md.
- Ejemplo de criterio:
  R1.2 WHEN el usuario registra un gasto con monto negativo
  THE SYSTEM SHALL rechazar el registro y mostrar el error junto al campo
  "monto".
- Datos de ejemplo siempre inventados, nunca movimientos o saldos reales.
-->
