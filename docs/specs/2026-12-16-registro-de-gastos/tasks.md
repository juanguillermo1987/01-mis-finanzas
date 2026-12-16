# Tareas: Registro de gastos

> Estado: Borrador
> Fecha: 2026-12-16
> Requisitos: `docs/specs/2026-12-16-registro-de-gastos/requirements.md`
> Diseño: `docs/specs/2026-12-16-registro-de-gastos/design.md`

## Resumen

La construcción se divide en 12 tareas y 3 fases: primero la base y el
almacenamiento (T1-T3), luego las reglas de gastos y el cálculo del resumen
(T4-T8) y al final las pantallas (T9-T12). Las reglas se construyen antes que
las pantallas para poder probarlas con datos de ejemplo sin abrir la app. El
stack y la moneda aún no están decididos, así que T1 y T2 nacen bloqueadas.

## Cómo leer este archivo

Estados: `[ ]` pendiente · `[~]` en curso · `[x]` hecha · `[!]` bloqueada.

Este archivo tiene dos partes: el plan (las tareas, arriba) y el registro de
construcción (al final). Durante la construcción, en el plan solo cambia el
estado de las tareas; si el plan cambia (una tarea nueva, partida o
descartada), se anota el motivo en el registro. Lo que pasa mientras se
construye (decisiones, desvíos del spec, resultado de las pruebas) va solo en
el registro, citando el número de tarea.

Todas las pruebas usan datos inventados (por ejemplo: monto 25000, Comida,
débito, 2026-12-10), nunca gastos reales de Juan.

## Tareas

### Fase 1: Base y almacenamiento

- [!] **T1. Dejar creada la base del proyecto, que arranca vacía y guarda solo en el equipo de Juan**
  - **Cubre:** R5.3
  - **Diseño:** Architecture (tres capas), decisión "Los datos solo en el equipo de Juan"
  - **Depende de:** decisión de stack (ver abajo)
  - **Hecha cuando:**
    - La app arranca y muestra una pantalla vacía.
    - Los comandos para instalar, ejecutar, probar y correr un solo test
      están en `CLAUDE.md` (hoy ese archivo dice que no existen).
    - R5.3: al usar la app con datos de ejemplo, el monitor de red no muestra
      ningún envío de datos a servicios externos.

- [!] **T2. Guardar y leer gastos y categorías en el equipo, informando si el guardado falla**
  - **Cubre:** R5.1, R5.2
  - **Diseño:** Almacenamiento; Data Models (Gasto y Categoría, monto entero)
  - **Depende de:** T1; decisión de moneda y decimales
  - **Hecha cuando:**
    - R5.1: se guardan 3 gastos de ejemplo y 2 categorías, se cierra y se
      vuelve a abrir, y los 5 registros siguen ahí con los mismos valores.
    - R5.2: con un fallo simulado de escritura, el almacenamiento devuelve un
      error (no un éxito) y los datos que ya estaban guardados no cambian.

- [ ] **T3. Ofrecer las categorías iniciales y aplicar las reglas para crear y borrar categorías**
  - **Cubre:** R3.1, R3.2, R3.3, R3.4
  - **Diseño:** Reglas de categorías; interfaz "Crear / eliminar categoría"
  - **Depende de:** T2
  - **Hecha cuando:**
    - R3.1: en la primera apertura existen las 6 categorías iniciales
      (Comida, Transporte, Hogar, Salud, Ocio, Otros).
    - R3.2: crear "Mascotas" la guarda y queda disponible para elegir.
    - R3.3: crear "" y crear "comida" (ya existe "Comida") son rechazados con
      su motivo.
    - R3.4: borrar "Comida" teniendo un gasto de ejemplo en esa categoría es
      impedido con el mensaje de reasignar o borrar primero; borrar una
      categoría sin gastos sí funciona.

### Fase 2: Reglas de gastos y cálculo del resumen

- [ ] **T4. Validar el monto, la categoría y el medio de pago de un gasto**
  - **Cubre:** R1.4, R1.5
  - **Diseño:** Reglas de gastos; interfaz "Guardar gasto" (errores)
  - **Depende de:** T3
  - **Hecha cuando:**
    - R1.4: monto vacío, 0 y -5 son rechazados y el error señala el campo
      "monto".
    - R1.5: un gasto sin categoría y otro sin medio de pago son rechazados y
      cada error indica el campo que falta.
    - Un gasto con monto 25000, Comida y débito pasa la validación.

- [ ] **T5. Detectar la fecha futura y el posible duplicado, pidiendo confirmación**
  - **Cubre:** R1.6, R1.7
  - **Diseño:** Reglas de gastos; Data Models (regla de duplicado)
  - **Depende de:** T4
  - **Hecha cuando:**
    - R1.6: un gasto con fecha posterior a hoy queda en espera de
      confirmación y no se guarda hasta recibirla.
    - R1.7: guardar dos gastos con igual monto, fecha, categoría y medio de
      pago avisa del duplicado; se guarda solo si se confirma y no se guarda
      si se cancela.

- [ ] **T6. Guardar un gasto con su fecha, y el crédito contado completo en la fecha de compra**
  - **Cubre:** R1.1, R1.3, R5.2
  - **Diseño:** Reglas de gastos; interfaz "Guardar gasto"; flujo de datos de
    registro
  - **Depende de:** T2, T4, T5
  - **Hecha cuando:**
    - R1.1: guardar monto 25000, Comida, débito, 2026-12-10 hace que aparezca
      al listar gastos.
    - R1.3: un gasto de 80000 con crédito el 2026-12-05 queda registrado por
      80000 completos en esa fecha.
    - R5.2: con un fallo simulado de guardado se devuelve el error y el gasto
      no queda guardado.

- [ ] **T7. Listar, editar y eliminar gastos con sus reglas**
  - **Cubre:** R2.1, R2.2, R2.3, R2.4
  - **Diseño:** Reglas de gastos; interfaces "Listar gastos" y "Editar /
    eliminar gasto"
  - **Depende de:** T6
  - **Hecha cuando:**
    - R2.1: con tres gastos de fechas distintas, la lista sale del más
      reciente al más antiguo con fecha, monto, categoría y medio de pago.
    - R2.2: editar un gasto con monto 0 es rechazado; con monto válido el
      cambio queda guardado.
    - R2.3: eliminar sin confirmar no hace nada; eliminar confirmando lo
      quita de la lista.
    - R2.4: sin gastos, la lista devuelve vacío junto con el mensaje de
      invitación a registrar el primero.

- [ ] **T8. Calcular el resumen de un mes por categoría y por medio de pago**
  - **Cubre:** R4.1, R4.2, R4.3, R4.4, R4.6, NF2
  - **Diseño:** Cálculo del resumen; interfaz "Resumen del mes"
  - **Depende de:** T2
  - **Hecha cuando:**
    - R4.1: sin indicar mes, devuelve el mes actual con su total.
    - R4.2: con gastos de ejemplo en varias categorías y medios, los totales
      por categoría y por medio de pago coinciden con la suma hecha a mano.
    - R4.3: pedir otro mes devuelve solo los gastos de ese mes.
    - R4.4: un mes sin gastos devuelve total 0 y el mensaje de que no hay
      gastos.
    - R4.6: en cada mes de prueba, suma por categoría = suma por medio de
      pago = total del mes.
    - NF2: con 5.000 gastos de ejemplo, calcular el resumen tarda menos de
      2 segundos (se anota el tiempo medido en el registro de construcción).

### Fase 3: Pantallas

- [ ] **T9. Construir la pantalla de registro de gastos**
  - **Cubre:** R1.1, R1.2, R1.4, R1.5, R1.6, R1.7, R5.2, NF1
  - **Diseño:** Pantalla de registro; flujo de datos de registro
  - **Depende de:** T6
  - **Hecha cuando:**
    - R1.2: al abrir la pantalla, la fecha viene en hoy y se puede cambiar.
    - R1.1: completar monto, categoría y medio y confirmar deja el gasto en
      la lista.
    - R1.4 y R1.5: con monto inválido el error aparece junto al campo
      "monto"; con categoría o medio sin elegir, el mensaje nombra el campo.
    - R1.6 y R1.7: la fecha futura y el duplicado muestran su aviso y
      permiten confirmar o cancelar.
    - R5.2: con un fallo simulado, se muestra "No se pudo guardar" y los
      campos conservan lo escrito.
    - NF1 (prueba manual): registrar un gasto típico toma máximo 10 segundos
      y 4 interacciones, sin contar escribir el monto.

- [ ] **T10. Construir la pantalla de lista de gastos**
  - **Cubre:** R2.1, R2.2, R2.3, R2.4
  - **Diseño:** Pantalla de lista
  - **Depende de:** T7
  - **Hecha cuando:**
    - R2.1: la lista muestra los gastos del más reciente al más antiguo.
    - R2.2: editar un gasto desde la lista con monto 0 muestra el error; con
      monto válido actualiza la fila.
    - R2.3: eliminar pide confirmación y solo quita el gasto si se confirma.
    - R2.4: sin gastos se ve el mensaje "Registra tu primer gasto".

- [ ] **T11. Construir la pantalla de categorías**
  - **Cubre:** R3.1, R3.2, R3.3, R3.4
  - **Diseño:** Pantalla de categorías
  - **Depende de:** T3
  - **Hecha cuando:**
    - R3.1: en la primera apertura se ven las 6 categorías iniciales.
    - R3.2: crear "Mascotas" la muestra en la lista y en el formulario de
      registro.
    - R3.3: crear "" o "comida" muestra "Ese nombre no es válido o ya
      existe".
    - R3.4: borrar una categoría con gastos muestra "Primero reasigna o borra
      sus gastos".

- [ ] **T12. Construir la pantalla de resumen mensual**
  - **Cubre:** R4.1, R4.2, R4.3, R4.4, R4.5
  - **Diseño:** Pantalla de resumen
  - **Depende de:** T8, T10
  - **Hecha cuando:**
    - R4.1 y R4.2: al abrirla se ve el mes actual con total, totales por
      categoría y totales por medio de pago.
    - R4.3: elegir otro mes muestra el resumen de ese mes.
    - R4.4: un mes sin gastos muestra total 0 y "No hay gastos este mes".
    - R4.5: con el resumen abierto, agregar, editar y eliminar un gasto de
      ejemplo cambia los totales sin hacer nada más.

## Decisiones pendientes que bloquean tareas

> Se heredan de "Decisiones pendientes" de `design.md`. Una tarea que dependa
> de una de ellas queda `[!]` hasta que Juan la resuelva.

- Stack (lenguaje, tipo de app, almacenamiento) → bloquea: T1 y, por
  dependencia, todas las demás (T2 a T12). Solo T1 y T2 están marcadas `[!]`;
  las otras quedan `[ ]` porque se desbloquean en cadena al construir T1.
- Moneda y decimales → bloquea: T2 (cómo se guarda el monto) y, al mostrar
  montos, T8 a T12.
- Exportar a Excel → no bloquea ninguna tarea (fuera de esta versión).

## Cobertura

| Requisito | Tareas |
|-----------|--------|
| R1 | T4, T5, T6, T9 |
| R2 | T7, T10 |
| R3 | T3, T11 |
| R4 | T8, T12 |
| R5 | T1, T2, T6, T9 |
| NF1 | T9 |
| NF2 | T8 |

## Registro de construcción

> Se llena al construir. Solo se agregan entradas, nunca se editan ni se
> borran. Lo más reciente va arriba. Tipos de entrada: Decisión · Resultado de
> pruebas · Desvío del spec · Cambio de tareas, cada una con fecha y número de
> tarea.
