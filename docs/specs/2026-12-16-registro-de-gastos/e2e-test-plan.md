# Plan de pruebas E2E: Registro de gastos
Spec: docs/specs/2026-12-16-registro-de-gastos · Fecha: 2026-12-21

## Precondiciones
- Supabase local arriba (`npm run db:start`). `playwright.config.ts` levanta su propio servidor en http://localhost:3100 con `FINANZAS_DATA_FILE` apuntando a un archivo temporal nuevo por corrida (nunca `data/`).
- La app exige sesión (spec de autenticación): cada caso crea su cuenta de ejemplo desde `/registro` con correo único `e2e.<Date.now()>.<n>@example.com` y clave `PruebaE2E-2026!`.
- **Los datos NO se aíslan por cuenta** (un solo almacén local por servidor): los casos comparten el archivo temporal de la corrida y corren en orden (1, 2, 3). Por eso los casos 2 y 3 no asumen lista vacía: comparan filas y total antes y después, y usan categorías propias del caso. Categorías: se comprueban por inclusión (una aserción por categoría inicial), no por lista exacta.
- Dos gastos con la misma fecha tienen orden no definido por el spec (hueco de R2.1): los casos usan fechas distintas cuando importa el orden.
- En los botones "Borrar <categoría>" usar nombre exacto (`exact: true`).
- Solo datos de ejemplo. Fecha por defecto = la de hoy; los casos no dependen de una fecha fija salvo donde se indica.
- Pantalla principal con: formulario "Registrar gasto" (Monto, Fecha, Categoría, Medio de pago, Guardar), "Lista de gastos", "Lista de categorías" y "Resumen del mes".

## Caso 1 - Happy path: registrar un gasto y verlo en la lista y en el resumen
- Cubre: R1.1, R1.2, R2.1, R2.2, R3.1, R4.1, R4.2, R4.5, R4.6, R5.1
- Pasos:
  1. Registrarse con una cuenta nueva y entrar a la pantalla principal.
  2. Comprobar que la lista de categorías ofrece Comida, Transporte, Hogar, Salud, Ocio y Otros, y que la lista de gastos muestra "Registra tu primer gasto".
  3. Comprobar que el campo Fecha viene con la fecha de hoy.
  4. Escribir Monto 25000, elegir Categoría Comida y Medio de pago Débito; pulsar Guardar.
  5. Repetir con Monto 80000, Hogar, Crédito.
  6. Editar el gasto de Comida a Monto 30000 y guardar (R2.2).
  7. Recargar la página (R5.1).
- Resultado esperado:
  - La lista de gastos muestra 2 filas, la más reciente primero, con monto, categoría, medio de pago y fecha (25000 / Comida / Débito y 80000 / Hogar / Crédito).
  - El mensaje "Registra tu primer gasto" ya no aparece.
  - Tras editar, la fila de Comida muestra 30000 (ya no 25000) y el total pasa a 110000; tras recargar siguen las 2 filas y el total 110000.
  - Antes de editar, "Resumen del mes" muestra el mes actual con total 105000, "Comida: 25000", "Hogar: 80000", "Débito: 25000" y "Crédito: 80000", sin recargar la página.

## Caso 2 - Fallido: monto inválido y campos sin elegir
- Cubre: R1.4, R1.5
- Pasos:
  1. Registrarse con una cuenta nueva y anotar cuántas filas hay en la lista de gastos y el total del resumen.
  2. Con Monto vacío, Categoría y Medio de pago sin elegir, pulsar Guardar.
  3. Escribir Monto 0 y pulsar Guardar; luego Monto -5 y pulsar Guardar.
  4. Escribir Monto 25000, elegir solo Categoría Comida (sin medio de pago) y pulsar Guardar.
- Resultado esperado:
  - Con monto vacío, 0 y -5 aparece junto al campo Monto "Ingresa un monto mayor que cero".
  - Sin categoría aparece "Falta elegir la categoría"; sin medio de pago, "Falta elegir el medio de pago".
  - En ningún intento se guarda nada: la cantidad de filas de la lista de gastos y el total del resumen son los mismos antes y después de los intentos (se leen antes de empezar; el caso corre después del 1).

## Caso 3 - Fallido: no se puede borrar una categoría con gastos ni crear una repetida
- Cubre: R3.3, R3.4
- Pasos:
  1. Registrarse con una cuenta nueva y guardar un gasto de 25000 en Comida con Débito.
  2. Pulsar "Borrar Comida" en la lista de categorías.
  3. Escribir "comida" (minúsculas) en "Nueva categoría" y pulsar Crear; luego dejarla vacía y pulsar Crear.
  4. Pulsar "Borrar Ocio" (categoría sin gastos).
- Resultado esperado:
  - Al borrar Comida aparece "Primero reasigna o borra sus gastos" y Comida sigue en la lista.
  - Al crear "comida" y al crear un nombre vacío aparece "Ese nombre no es válido o ya existe" y la lista de categorías no cambia.
  - Ocio sí desaparece de la lista de categorías.

## Huecos del spec y límites
- **Orden de avisos (fecha futura + duplicado a la vez):** el spec no lo define; no se prueba y queda para decisión de Juan (R1.6, R1.7).
- **R5.3 (sin red a servicios externos):** no es observable en estos casos y el proyecto ya incluye Supabase; queda fuera.
