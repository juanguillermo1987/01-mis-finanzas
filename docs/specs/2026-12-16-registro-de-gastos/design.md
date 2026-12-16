# Diseño: Registro de gastos

> Estado: Borrador
> Fecha: 2026-12-16
> Requisitos: `docs/specs/2026-12-16-registro-de-gastos/requirements.md`

## Resumen

La app tiene tres capas simples: pantallas (lo que Juan ve), reglas (validan
y calculan) y almacenamiento (guarda en el equipo de Juan). Todas las reglas
viven en un solo lugar, separadas de las pantallas, para poder probarlas con
datos de ejemplo. El resumen mensual se calcula siempre desde la lista de
gastos guardados, no se guarda aparte, así nunca queda desactualizado
(R4.5, R4.6). Cubre R1 a R5 y NF1, NF2. El stack todavía no está definido y se
decide aparte (ver "Decisiones pendientes"); este diseño no depende de uno en
particular.

## Decisiones pendientes

> No se deciden en silencio. Bloquean empezar a construir.

- **Stack (lenguaje, tipo de app, almacenamiento):** depende de dónde la usará
  Juan (computador, celular o ambos), una pregunta abierta de los requisitos.
  Mi recomendación: una app web que corre local, con los datos guardados en tu
  propio equipo (cumple R5.3); sirve en computador y celular sin instalar
  nada. Alternativa: app solo de escritorio, más simple pero sin celular.
- **Moneda y decimales:** si usa decimales cambia cómo se guarda el monto
  (ver modelo de datos). Pregunta abierta de los requisitos.
- **Exportar a Excel:** fuera de esta versión; solo se deja el diseño listo
  para agregarlo (los datos están en un formato simple).

## Architecture

```mermaid
flowchart LR
    UI[Pantallas] --> R[Reglas]
    R --> S[Almacenamiento]
    S --> D[(Datos locales de Juan)]
```

| Componente | Responsabilidad | Requisitos |
|------------|-----------------|------------|
| Pantalla de registro | Formulario rápido; muestra errores junto al campo; pide confirmaciones (fecha futura, duplicado) | R1, NF1 |
| Pantalla de lista | Muestra gastos, edita y elimina con confirmación; estado vacío | R2 |
| Pantalla de categorías | Lista y crea categorías | R3 |
| Pantalla de resumen | Muestra totales del mes elegido | R4, NF2 |
| Reglas de gastos | Valida monto, categoría, medio, fecha; detecta duplicados | R1, R2.2 |
| Reglas de categorías | Valida nombre único y evita borrar categorías con gastos | R3 |
| Cálculo del resumen | Suma por categoría y por medio de pago de un mes | R4 |
| Almacenamiento | Guarda y lee gastos y categorías; informa si falla | R5 |

**Decisiones de diseño**

- **El resumen se calcula al momento, no se guarda:** así R4.5 y R4.6 se
  cumplen siempre. Alternativa descartada: guardar totales precalculados,
  porque podrían quedar desfasados al editar o borrar. Con 5.000 gastos
  calcular es suficientemente rápido (NF2); habría que verificarlo al probar.
- **Los datos solo en el equipo de Juan:** cumple R5.3 y la regla de
  privacidad del proyecto. Alternativa descartada: servicio en la nube, por
  datos sensibles y por complejidad innecesaria para un solo usuario.
- **Medio de pago crédito = un gasto más:** sin pagos de tarjeta ni deuda, no
  hay doble conteo (R1.3). Alternativa descartada: modelar la deuda ahora; es
  una feature aparte.
- **Reglas separadas de las pantallas:** permite convertir cada criterio EARS
  en una prueba sin abrir la app.

## Data Flow

```mermaid
sequenceDiagram
    actor J as Juan
    participant P as Pantalla de registro
    participant R as Reglas de gastos
    participant S as Almacenamiento
    J->>P: Monto, categoría, medio, fecha
    P->>R: Validar gasto
    R-->>P: Errores, o aviso (fecha futura / duplicado)
    P-->>J: Muestra errores o pide confirmar
    J->>P: Confirma
    P->>R: Guardar gasto
    R->>S: Guardar
    S-->>R: Éxito o fallo
    R-->>P: Resultado
    P-->>J: Gasto en la lista, o aviso de fallo conservando lo escrito
```

**Resumen del mes:** la pantalla pide al cálculo el mes elegido; este lee los
gastos de ese mes, suma por categoría y por medio de pago, y devuelve los
totales junto con el total del mes. Por construcción ambas sumas coinciden
con el total (R4.6).

## Interfaces

Interfaces internas entre pantallas y reglas.

### Guardar gasto

- **Entrada:** monto, fecha, categoría, medio de pago, confirmaciones dadas
  (fecha futura, duplicado).
- **Salida:** gasto guardado con su identificador.
- **Errores:** monto inválido (R1.4); categoría o medio faltante (R1.5);
  fecha futura sin confirmar (R1.6); duplicado sin confirmar (R1.7); fallo de
  almacenamiento (R5.2).
- **Requisitos:** R1.1-R1.7, R2.2

### Editar / eliminar gasto

- **Entrada:** identificador (y los campos nuevos si edita); confirmación si
  elimina.
- **Salida:** gasto actualizado, o eliminado.
- **Errores:** mismas validaciones que guardar; gasto inexistente; eliminar
  sin confirmación (no hace nada).
- **Requisitos:** R2.2, R2.3

### Listar gastos

- **Entrada:** ninguna (o un mes, opcional).
- **Salida:** gastos del más reciente al más antiguo; lista vacía si no hay.
- **Requisitos:** R2.1, R2.4

### Crear / eliminar categoría

- **Entrada:** nombre; o identificador para eliminar.
- **Salida:** categoría creada o eliminada.
- **Errores:** nombre vacío o repetido sin distinguir mayúsculas (R3.3);
  eliminar categoría con gastos (R3.4).
- **Requisitos:** R3.1-R3.4

### Resumen del mes

- **Entrada:** mes (por defecto el actual).
- **Salida:** total del mes, totales por categoría, totales por medio de pago.
- **Errores:** mes sin gastos devuelve cero y un mensaje (R4.4).
- **Requisitos:** R4.1-R4.6

## Data Models

| Entidad | Campo | Tipo | Reglas |
|---------|-------|------|--------|
| Gasto | id | identificador | único, generado por el sistema |
| Gasto | monto | número entero en la unidad menor de la moneda | mayor que 0; entero para evitar errores de redondeo |
| Gasto | fecha | fecha (sin hora) | obligatoria; futura requiere confirmación |
| Gasto | categoria_id | referencia | obligatoria; debe existir |
| Gasto | medio_pago | efectivo, debito o credito | obligatorio, uno de los tres |
| Categoría | id | identificador | único |
| Categoría | nombre | texto | obligatorio; único sin distinguir mayúsculas |

Duplicado (R1.7): mismo monto, fecha, categoría y medio de pago.
Categorías iniciales (R3.1): Comida, Transporte, Hogar, Salud, Ocio, Otros.

Ejemplo (datos inventados):

```json
{ "id": "ejemplo-001", "monto": 25000, "fecha": "2026-12-10",
  "categoria": "Comida", "medio_pago": "debito" }
```

## Error Handling

| Situación | Comportamiento | Mensaje al usuario | Requisito |
|-----------|----------------|--------------------|-----------|
| Monto vacío, cero o negativo | Rechaza, no guarda | "Ingresa un monto mayor que cero" (junto al campo) | R1.4 |
| Falta categoría o medio | Rechaza, no guarda | "Falta elegir la categoría" / "el medio de pago" | R1.5 |
| Fecha futura | Pide confirmación | "La fecha es futura. ¿Guardar igual?" | R1.6 |
| Posible duplicado | Pide confirmación | "Ya hay un gasto igual. ¿Guardar de todos modos?" | R1.7 |
| Nombre de categoría vacío o repetido | Rechaza | "Ese nombre no es válido o ya existe" | R3.3 |
| Eliminar categoría con gastos | Impide | "Primero reasigna o borra sus gastos" | R3.4 |
| Mes sin gastos | Total cero | "No hay gastos este mes" | R4.4 |
| Lista vacía | Estado vacío | "Registra tu primer gasto" | R2.4 |
| Falla el guardado | No guarda, conserva lo escrito | "No se pudo guardar. Intenta de nuevo" | R5.2 |

## Unit Testing Strategy

- **Qué se prueba:** validaciones, detección de duplicados, reglas de
  categorías y cálculo del resumen (las "Reglas" y el "Cálculo"), más el
  almacenamiento con un fallo simulado.
- **Casos por requisito:** cada criterio EARS tiene al menos un caso.
- **Datos de prueba:** siempre inventados, nunca reales.

| Requisito | Caso de prueba | Resultado esperado |
|-----------|----------------|--------------------|
| R1.1 | Guardar monto 25000, Comida, débito | Aparece en la lista |
| R1.2 | Abrir registro | Fecha propuesta = hoy, editable |
| R1.3 | Gasto con crédito | Cuenta completo en su fecha de compra |
| R1.4 | Monto vacío, 0 y -5 | Rechazado, error en "monto" |
| R1.5 | Sin categoría; sin medio | Rechazado, indica el campo |
| R1.6 | Fecha futura | Pide confirmación antes de guardar |
| R1.7 | Dos gastos idénticos | Aviso; se guarda solo si confirma |
| R2.1 | Tres gastos de fechas distintas | Orden del más reciente al más antiguo |
| R2.2 | Editar con monto 0 | Rechazado; con monto válido, actualiza lista y resumen |
| R2.3 | Eliminar con y sin confirmar | Solo se elimina si confirma |
| R2.4 | Sin gastos | Lista vacía con mensaje |
| R3.1 | Primera apertura | Existen las 6 categorías iniciales |
| R3.2 | Crear "Mascotas" | Disponible al registrar |
| R3.3 | Crear "" y "comida" | Ambos rechazados |
| R3.4 | Borrar categoría con gastos | Impedido con mensaje |
| R4.1 | Abrir resumen | Mes actual con su total |
| R4.2 | Gastos de varias categorías y medios | Totales correctos por cada uno |
| R4.3 | Cambiar de mes | Muestra ese mes |
| R4.4 | Mes sin gastos | Total 0 y mensaje |
| R4.5 | Editar o borrar un gasto | Resumen cambia sin otra acción |
| R4.6 | Varios gastos | Suma por categoría = suma por medio = total |
| R5.1 | Cerrar y reabrir | Datos intactos |
| R5.2 | Fallo simulado al guardar | Aviso y lo escrito se conserva |
| R5.3 | Revisar uso de la red | No hay envío de datos a servicios externos |
| NF1 | Registrar un gasto típico (prueba manual) | Máximo 10 s y 4 interacciones |
| NF2 | Resumen con 5.000 gastos de ejemplo | Menos de 2 s |

## Trazabilidad

| Requisito | Cubierto por |
|-----------|--------------|
| R1 | Pantalla de registro, Reglas de gastos, interfaz "Guardar gasto" |
| R2 | Pantalla de lista, Reglas de gastos, interfaces "Editar / eliminar" y "Listar" |
| R3 | Pantalla de categorías, Reglas de categorías |
| R4 | Pantalla de resumen, Cálculo del resumen |
| R5 | Almacenamiento (datos locales) |
| NF1 | Pantalla de registro (diseño del formulario) |
| NF2 | Cálculo del resumen |
