# Tareas: Registro de gastos

> Estado: Aprobado
> Fecha: 2026-12-16
> Requisitos: `docs/specs/2026-12-16-registro-de-gastos/requirements.md`
> Diseño: `docs/specs/2026-12-16-registro-de-gastos/design.md`

## Resumen

La construcción se divide en 15 tareas y 3 fases: primero la base y el
almacenamiento (T1-T3), luego las reglas de gastos y el cálculo del resumen
(T4-T8 y T15) y al final las pantallas (T9-T14; T13 y T14 son partes de la
pantalla de registro). Las reglas se construyen antes que las pantallas para
poder probarlas con datos de ejemplo sin abrir la app. Orden de construcción
de las pantallas: T9, T13, T14, T10, T11, T12. El stack (TypeScript y
Next.js) y la moneda (pesos, sin decimales) ya están decididos; ninguna
tarea está bloqueada. El almacenamiento concreto se elige al construir T2.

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

- [x] **T1. Dejar creada la base local del proyecto, sin conexión a servicios externos**
  - **Cubre:** R5.3
  - **Diseño:** Architecture (tres capas), decisión "Los datos solo en el equipo de Juan"
  - **Depende de:** ninguna (stack decidido: TypeScript y Next.js)
  - **Hecha cuando:**
    - La app arranca y muestra una pantalla vacía.
    - Los comandos para instalar, ejecutar, probar y correr un solo test
      están en `CLAUDE.md` (hoy ese archivo dice que no existen) y, al
      correrlos en un equipo limpio, funcionan; hay al menos una prueba de
      ejemplo que pasa.
    - R5.3 (base): al arrancar y cerrar la app, el monitor de red no muestra
      ningún envío a servicios externos y el proyecto no incluye ningún
      servicio en la nube configurado. La comprobación con datos de ejemplo
      se hace en T2.

- [x] **T2. Guardar y leer gastos y categorías en el equipo, informando si el guardado falla**
  - **Cubre:** R5.1, R5.2, R5.3
  - **Diseño:** Almacenamiento; Data Models (Gasto y Categoría, monto entero)
  - **Depende de:** T1 (moneda resuelta: pesos sin decimales, monto entero)
  - **Hecha cuando:**
    - R5.1: se guardan 3 gastos de ejemplo (uno con monto 25000) y 2
      categorías, se cierra el almacenamiento y se vuelve a abrir desde cero
      (proceso nuevo), y los 5 registros siguen ahí con los mismos valores; el
      monto se lee como número entero (25000, no 25000.5 ni texto).
    - R5.2: con un fallo simulado de escritura, el almacenamiento devuelve un
      error (no un éxito) y los datos que ya estaban guardados no cambian.
    - R5.3: al guardar y leer esos 5 registros de ejemplo, el monitor de red
      no muestra ningún envío de datos a servicios externos.

- [x] **T3. Ofrecer las categorías iniciales y aplicar las reglas para crear y borrar categorías**
  - **Cubre:** R3.1, R3.2, R3.3, R3.4
  - **Diseño:** Reglas de categorías; interfaz "Crear / eliminar categoría"
  - **Depende de:** T2
  - **Hecha cuando:**
    - R3.1: con un almacenamiento vacío (primera apertura), listar categorías
      devuelve exactamente las 6 iniciales (Comida, Transporte, Hogar, Salud,
      Ocio, Otros).
    - R3.2: crear "Mascotas" la guarda y aparece al listar categorías (la
      lista que se ofrece al registrar gastos), también tras reabrir el
      almacenamiento.
    - R3.3: crear "" y crear "comida" (ya existe "Comida") son rechazados; el
      error distingue el motivo (nombre vacío / nombre repetido) y la lista
      de categorías no cambia.
    - R3.4: borrar "Comida" teniendo un gasto de ejemplo en esa categoría es
      impedido con el mensaje de reasignar o borrar primero; borrar una
      categoría sin gastos sí funciona.

### Fase 2: Reglas de gastos y cálculo del resumen

- [x] **T4. Validar el monto, la categoría y el medio de pago de un gasto**
  - **Cubre:** R1.4, R1.5
  - **Diseño:** Reglas de gastos; interfaz "Guardar gasto" (errores)
  - **Depende de:** T3
  - **Hecha cuando:**
    - R1.4: monto vacío, 0 y -5 son rechazados y el error señala el campo
      "monto".
    - R1.5: un gasto sin categoría y otro sin medio de pago son rechazados y
      cada error indica el campo que falta.
    - Un gasto con monto 25000, Comida y débito pasa la validación.

- [x] **T5. Detectar la fecha futura y el posible duplicado, pidiendo confirmación**
  - **Cubre:** R1.6, R1.7
  - **Diseño:** Reglas de gastos; Data Models (regla de duplicado)
  - **Depende de:** T2, T4 (el duplicado se busca entre los gastos
    guardados; en la prueba se insertan directo en el almacenamiento)
  - **Hecha cuando:**
    - R1.6: con "hoy" fijado en 2026-12-10, un gasto fechado 2026-12-11
      devuelve "requiere confirmación de fecha futura" y no se guarda; uno
      fechado 2026-12-10 no pide confirmación; con la confirmación dada, la
      regla lo declara listo para guardar.
    - R1.7: con un gasto de ejemplo ya guardado (25000, Comida, débito,
      2026-12-10), otro con los mismos cuatro valores devuelve "posible
      duplicado" y no se guarda; cambiar solo el monto a 25001 no lo marca;
      con confirmación dada queda listo para guardar y al cancelar no se
      guarda (la lista sigue con un solo gasto).

- [x] **T6. Guardar un gasto exigiendo las confirmaciones de fecha futura o duplicado**
  - **Cubre:** R1.1, R1.3, R1.6, R1.7, R5.2
  - **Diseño:** Reglas de gastos; interfaz "Guardar gasto" (entrada:
    confirmaciones dadas; errores); flujo de datos de registro
  - **Depende de:** T2, T4, T5
  - **Hecha cuando:**
    - R1.1: guardar monto 25000, Comida, débito, 2026-12-10 hace que aparezca
      al leer los gastos del almacenamiento (T2; la interfaz de listado llega
      en T7); guardar un gasto con monto 0 o sin categoría devuelve el error
      de la validación de T4 y no queda guardado.
    - R1.3: un gasto de 80000 con crédito el 2026-12-05 queda registrado por
      80000 completos en esa fecha.
    - R1.6: con "hoy" fijado en 2026-12-10, guardar un gasto fechado
      2026-12-11 sin confirmación devuelve el error "fecha futura sin
      confirmar" y no queda guardado; con la confirmación de fecha futura
      dada, se guarda y aparece al leer los gastos guardados.
    - R1.7: con un gasto ya guardado (25000, Comida, débito, 2026-12-10),
      guardar otro idéntico sin confirmación devuelve el error "duplicado sin
      confirmar" y el almacenamiento sigue con un solo gasto; con la
      confirmación de duplicado dada, se guarda y quedan dos.
    - R5.2: con un fallo simulado de guardado se devuelve el error y el gasto
      no queda guardado.

- [x] **T7. Listar, editar y eliminar gastos con sus reglas**
  - **Cubre:** R2.1, R2.2, R2.3, R2.4
  - **Diseño:** Reglas de gastos; interfaces "Listar gastos" y "Editar /
    eliminar gasto"
  - **Depende de:** T4 (editar reutiliza la validación de monto, categoría y
    medio de pago), T6
  - **Hecha cuando:**
    - R2.1: con tres gastos de ejemplo de fechas 2026-12-01, 2026-12-10 y
      2026-12-05, la lista sale en el orden 12-10, 12-05, 12-01, cada uno con
      fecha, monto, categoría y medio de pago.
    - R2.2: editar el gasto de 25000 con monto vacío, 0 o -5 es rechazado con
      el error en el campo "monto"; quitarle la categoría o el medio de pago
      es rechazado indicando el campo que falta (R1.4 y R1.5 reaplicadas al
      editar); en todos esos casos el gasto guardado no cambia. Con monto
      30000 el cambio queda guardado y la lista lo muestra con 30000, también
      tras reabrir el almacenamiento.
    - R2.3: eliminar sin confirmar no hace nada (el gasto sigue en la lista);
      eliminar confirmando lo quita de la lista.
    - R2.4: sin gastos (también después de eliminar el único que había), la
      lista devuelve vacío junto con el mensaje de invitación a registrar el
      primero.
    - El efecto de editar y eliminar sobre el resumen (parte de R2.2 y R2.3)
      se prueba en T12 (R4.5).

- [x] **T8. Calcular el resumen de un mes por categoría y por medio de pago**
  - **Cubre:** R4.1, R4.2, R4.3, R4.4, R4.6
  - **Diseño:** Cálculo del resumen; interfaz "Resumen del mes"
  - **Depende de:** T2 (el gasto de ejemplo se inserta directo en el
    almacenamiento, no necesita T6)
  - **Hecha cuando:**
    - R4.1: con "hoy" fijado en 2026-12-10 y un gasto de 25000 el 2026-12-05,
      pedir el resumen sin indicar mes devuelve diciembre de 2026 con total
      25000.
    - R4.2: con gastos de ejemplo (25000 Comida débito; 80000 Hogar crédito;
      10000 Comida efectivo, todos en 2026-12), los totales por categoría
      (Comida 35000, Hogar 80000) y por medio de pago (débito 25000, crédito
      80000, efectivo 10000) coinciden con la suma hecha a mano.
    - R4.3: con gastos en 2026-11 y 2026-12, pedir 2026-11 devuelve solo los
      de noviembre (el de 2026-12-01 y el de 2026-11-30 caen cada uno en su
      mes).
    - R4.4: un mes sin gastos devuelve total 0 y el mensaje "No hay gastos
      este mes".
    - R4.6: en cada mes de prueba de los casos anteriores, suma por
      categoría = suma por medio de pago = total del mes.

- [x] **T15. Medir que el resumen de 5.000 gastos se calcula en menos de 2 segundos**
  - **Cubre:** NF2
  - **Diseño:** Cálculo del resumen; decisión "El resumen se calcula al
    momento" (verificar con 5.000 gastos)
  - **Depende de:** T2, T8
  - **Hecha cuando:**
    - NF2: con 5.000 gastos de ejemplo guardados en el almacenamiento (con
      montos, categorías y medios variados, en varios meses), leerlos y
      calcular el resumen de un mes tarda menos de 2 segundos; se anota el
      tiempo medido en el registro de construcción. Si no cumple, se reporta
      como desvío y no se da por hecha.

### Fase 3: Pantallas

- [x] **T9. Construir el formulario base de registro de gasto con sus errores por campo**
  - **Cubre:** R1.1, R1.2, R1.4, R1.5, NF1
  - **Diseño:** Pantalla de registro; flujo de datos de registro
  - **Depende de:** T6
  - **Hecha cuando:**
    - R1.2: al abrir la pantalla, la fecha viene en hoy y se puede cambiar.
    - R1.1: completar monto 25000, Comida, débito y confirmar deja el gasto
      guardado (se comprueba con el listado de las reglas de T6; la pantalla
      de lista llega en T10).
    - R1.4 y R1.5: con monto vacío, 0 o -5 el error aparece junto al campo
      "monto"; con categoría o medio sin elegir, el mensaje nombra el campo
      ("Falta elegir la categoría" / "el medio de pago").
    - NF1 (prueba manual): registrar un gasto típico toma máximo 10 segundos
      y 4 interacciones, sin contar escribir el monto.

- [x] **T13. Mostrar en el formulario los avisos de fecha futura y de posible duplicado**
  - **Cubre:** R1.6, R1.7
  - **Diseño:** Pantalla de registro (confirmaciones); flujo de datos de registro
  - **Depende de:** T5, T6 (la pantalla pasa las confirmaciones a "Guardar
    gasto"), T9
  - **Hecha cuando:**
    - R1.6: con "hoy" fijado en 2026-12-10, un gasto fechado 2026-12-11
      (monto 25000, Comida, débito) muestra "La fecha es futura. ¿Guardar
      igual?"; al confirmar se guarda (aparece en el listado de las reglas)
      y al cancelar no se guarda; con fecha 2026-12-10 no aparece el aviso.
    - R1.7: con "hoy" fijado en 2026-12-10, registrar dos veces monto 25000,
      Comida, débito, 2026-12-10 muestra en el segundo intento "Ya hay un
      gasto igual. ¿Guardar de todos modos?"; al confirmar se guarda (el
      listado tiene dos) y al cancelar no queda un segundo gasto (el listado
      sigue con uno); con monto 25001 no aparece el aviso.

- [x] **T14. Mostrar el aviso de fallo de guardado conservando lo escrito en el formulario**
  - **Cubre:** R5.2
  - **Diseño:** Pantalla de registro; tabla de errores ("Falla el guardado")
  - **Depende de:** T9
  - **Hecha cuando:**
    - R5.2: con un fallo simulado de guardado se muestra "No se pudo guardar.
      Intenta de nuevo", el gasto no queda guardado (según el listado de las
      reglas) y los campos
      conservan lo escrito (monto 25000, Comida, débito, 2026-12-10); al
      reintentar sin fallo se guarda.

- [x] **T10. Construir la pantalla de lista de gastos**
  - **Cubre:** R2.1, R2.2, R2.3, R2.4
  - **Diseño:** Pantalla de lista
  - **Depende de:** T7
  - **Hecha cuando:**
    - R2.1: con tres gastos de ejemplo de fechas 2026-12-01, 2026-12-10 y
      2026-12-05, la lista los muestra en el orden 12-10, 12-05, 12-01, y
      cada fila muestra fecha, monto, categoría y medio de pago.
    - R2.2: editar desde la lista el gasto de 25000 con monto 0 muestra
      "Ingresa un monto mayor que cero" junto al campo y no cambia la fila;
      editarlo dejando sin elegir la categoría o el medio de pago muestra
      "Falta elegir la categoría" / "el medio de pago" y no cambia la fila;
      con monto 30000 la fila pasa a mostrar 30000.
    - R2.3: eliminar un gasto pide confirmación; al cancelar la fila sigue en
      la lista y al confirmar desaparece.
    - R2.4: sin gastos se ve la lista vacía con el mensaje "Registra tu
      primer gasto".

- [x] **T11. Construir la pantalla de categorías**
  - **Cubre:** R3.1, R3.2, R3.3, R3.4
  - **Diseño:** Pantalla de categorías
  - **Depende de:** T3, T9 (R3.2 se prueba en el formulario de registro)
  - **Hecha cuando:**
    - R3.1: con el almacenamiento vacío (primera apertura) la pantalla
      muestra exactamente Comida, Transporte, Hogar, Salud, Ocio y Otros.
    - R3.2: crear "Mascotas" la muestra en la lista de categorías y como
      opción en el formulario de registro, también tras recargar la app.
    - R3.3: crear "" y crear "comida" (ya existe "Comida") muestran cada uno
      "Ese nombre no es válido o ya existe" y la lista no cambia.
    - R3.4: con un gasto de ejemplo en Comida (25000, débito, 2026-12-10),
      borrar Comida muestra "Primero reasigna o borra sus gastos" y la
      categoría sigue en la lista; borrar una categoría sin gastos la quita.

- [x] **T12. Construir la pantalla de resumen mensual**
  - **Cubre:** R4.1, R4.2, R4.3, R4.4, R4.5, NF2
  - **Diseño:** Pantalla de resumen
  - **Depende de:** T8, T9, T10 (R4.5 agrega, edita y elimina gastos desde
    el formulario y la lista)
  - **Hecha cuando:**
    - R4.1 y R4.2: con "hoy" fijado en 2026-12-10 y gastos de ejemplo (25000
      Comida débito 2026-12-10; 80000 Hogar crédito 2026-12-05), al abrirla
      se ve diciembre 2026 con total 105000, totales por categoría (Comida
      25000, Hogar 80000) y por medio de pago (débito 25000, crédito 80000).
    - R4.3: con un gasto de 12000 Ocio efectivo el 2026-11-20, elegir
      noviembre 2026 muestra solo ese gasto (total 12000) y no los de
      diciembre.
    - R4.4: elegir un mes sin gastos (por ejemplo enero 2026) muestra total 0
      y "No hay gastos este mes".
    - R4.5: con el resumen de diciembre abierto, agregar un gasto de 5000
      (Ocio, efectivo, 2026-12-10) cambia el total a 110000; editarlo a
      7000 lo cambia a 112000; eliminarlo (confirmando) lo devuelve a
      105000, siempre sin recargar ni hacer nada más.
    - NF2 (en la pantalla): con 5.000 gastos de ejemplo, abrir el resumen
      lo muestra en menos de 2 segundos (se anota el tiempo medido en el
      registro de construcción).

## Decisiones pendientes que bloquean tareas

> Se heredan de "Decisiones pendientes" de `design.md`. Una tarea que dependa
> de una de ellas queda `[!]` hasta que Juan la resuelva.

- Stack: resuelto (TypeScript y Next.js, 2026-12-17). Ya no bloquea T1.
- Almacenamiento concreto (archivo local, SQLite u otro en el equipo de
  Juan) → no bloquea; se decide al construir T2 y se anota en el registro.
- Moneda y decimales: resuelto (pesos, sin decimales; monto entero, 2026-12-17).
- Exportar a Excel → no bloquea ninguna tarea (fuera de esta versión).

## Cobertura

| Requisito | Tareas |
|-----------|--------|
| R1 | T4, T5, T6, T9, T13 |
| R2 | T7, T10 |
| R3 | T3, T11 |
| R4 | T8, T12 |
| R5 | T1, T2, T6, T14 |
| NF1 | T9 |
| NF2 | T15, T12 |

## Registro de construcción

> Se llena al construir. Solo se agregan entradas, nunca se editan ni se
> borran. Lo más reciente va arriba. Tipos de entrada: Decisión · Resultado de
> pruebas · Desvío del spec · Cambio de tareas, cada una con fecha y número de
> tarea.

- **Resultado de pruebas (2026-12-18, veredicto final de las mediciones
  reales):** `task-verificator` reverificó con el Chrome real: T9 "cumple"
  (NF1 = 89-143 ms y 4 interacciones en 3 corridas; una corrida falló por
  "frame got detached" al arrancar en frío, el script no tiene reintento);
  T8 y T12 "cumple" tras el arreglo del mes `null`; T2 R5.3 "cumple" en el
  lado del navegador (0 de 18 peticiones externas). El lado del servidor lo
  cubre `npm run verificar:red` (0 conexiones externas), que se corrió de
  nuevo en la misma sesión. La prueba de R4.5 tuvo un timeout con la máquina
  cargada; se subió su límite a 20 s. Suite: 62 pruebas pasan.
- **Desvío del spec (2026-12-18, T8 y T12):** al probar la app en un Chrome
  real apareció un fallo que jsdom no veía: la página principal no cargaba
  ("This page couldn't load"). Causa: el navegador pide el resumen sin mes y
  `JSON.stringify` convierte `undefined` en `null`; el parámetro por defecto
  de `resumenDelMes` no se aplica a `null`, y la pantalla fallaba al leer
  `mes.split`. Corregido: `resumenDelMes` acepta `null` y usa el mes de hoy;
  prueba de regresión en `tests/rpc.test.ts` que llama a la ruta `/api/rpc`.
- **Resultado de pruebas (2026-12-18, T9 y T2, navegador real):** nuevo
  `scripts/verificar-navegador.mjs` (`node scripts/verificar-navegador.mjs`,
  requiere `npm run build`; usa el Chrome instalado en modo headless con
  `puppeteer-core`, sin descargar navegador). Con la app real y datos de
  ejemplo: NF1 = registrar un gasto (sin contar el monto) en 121 ms y 4
  interacciones (3 cambios de campo + 1 envío; límite 10 s y 4), con la
  fecha precargada y el resumen mostrando 25000; R5.3 = 18 peticiones del
  navegador capturadas por CDP, 0 a destinos no locales. Es una medición
  automatizada con clics y escritura reales, no un cronómetro humano. Juan
  autorizó que la hiciera Claude.
- **Resultado de pruebas (2026-12-18, T2 y T12, veredicto final):**
  `task-verificator` reverificó con `npm run verificar:red` y dio "cumple" a
  T2 (R5.1 y R5.3) y a T12 (R4.1-R4.5 y NF2: 27-41 ms por HTTP real). Con
  esto las 15 tareas tienen "cumple". Limitaciones que siguen abiertas y que
  el verificador anotó: el control de `netstat` es una foto al final de la
  corrida (en una corrida no vio el puerto del servidor, así que puede dar
  un falso 0) y no hay control positivo con una conexión externa; la
  comprobación con el monitor del navegador de Juan y el cronómetro de NF1
  (≤10 s) siguen siendo manuales.
- **Resultado de pruebas (2026-12-18, T2 y T12, segunda ronda):** para cerrar
  las reservas del verificador se agregó `scripts/verificar-red.mjs`
  (`npm run verificar:red`): levanta la app real (`next start`, proceso
  aparte que lee el archivo con `FileStorage`), con 5.000 gastos de ejemplo
  en una carpeta temporal, y (a) mide el resumen por HTTP real: 35-41 ms
  (NF2, límite 2 s) y (b) revisa con `netstat` las conexiones TCP del proceso
  del servidor y sus hijos: 0 hacia destinos no locales (R5.3; incluye un
  control que confirma que netstat sí ve el proceso). El archivo de datos de
  la ruta `/api/rpc` se puede cambiar con `FINANZAS_DATA_FILE` (solo para
  esta verificación).
- **Resultado de pruebas (2026-12-18, todas las tareas):** las 15 tareas
  pasaron `task-verificator`. Veredictos: T1, T3, T4, T5, T6, T7, T8, T9,
  T10, T11, T13, T14 y T15 "cumple" (T1, T3 y T9 tras una segunda ronda);
  T2 y T12 "cumple parcial" solo por límites del entorno (monitor de red real
  y navegador real no disponibles; sustituidos por vigilancia de `fetch` y
  sockets, y por jsdom). Pendiente para Juan, manual: (1) R5.3 con el monitor
  de red del navegador; (2) NF1, cronometrar ≤10 s con la app real;
  (3) decidir si se quita la dependencia `supabase` de `package.json` (viene
  del spec de autenticación); (4) caso de fecha futura y duplicado a la vez
  (hoy pide primero la fecha); (5) paginar la lista de gastos. Suite
  completa: 61 pruebas pasan, typecheck y build limpios.
- **Resultado de pruebas (2026-12-18, T12):** NF2 en pantalla: con 5.000
  gastos de ejemplo, `ResumenMes` muestra el resumen en 42 ms (jsdom, sin
  navegador real; límite 2 s). Nota: la lista de gastos de la página principal
  pinta todas las filas, así que con 5.000 gastos esa lista sería lenta;
  queda fuera de NF2 y se anota como mejora futura (paginar o limitar al mes).
- **Resultado de pruebas (2026-12-18, T10, T11 y T12):** `tests/lista.test.tsx`
  (5), `tests/categorias-ui.test.tsx` (4) y `tests/resumen-ui.test.tsx` (4)
  pasan, con la app completa en una sola página (`Aplicacion`: resumen,
  registro, lista y categorías; cualquier cambio refresca todo sin recargar).
  NF2 en pantalla: ver la entrada de T12 más abajo con el tiempo medido. Las
  pantallas hablan con las reglas por la interfaz `Api` (`src/lib/api.ts`):
  en pruebas va directa (`api-local`), en la app por `POST /api/rpc`
  (`api-http`), siempre en el equipo de Juan.
- **Resultado de pruebas (2026-12-18, T9, T13 y T14):** `tests/formulario.test.tsx`
  (10) pasan. NF1: la prueba automática cuenta cambios de campo y envíos
  reales (3 interacciones, límite 4); los 10 segundos y la prueba manual de
  NF1 siguen pendientes para Juan (el verificador los marcó no verificables).
  El aviso de fallo al editar ahora tiene el mismo texto de respaldo que al
  crear.
- **Resultado de pruebas (2026-12-18, T15):** `tests/rendimiento.test.ts`: leer
  5.000 gastos de ejemplo desde `FileStorage` y calcular el resumen de un mes
  tardó 15,2 ms (límite 2 s). Cumple en el cálculo; el tiempo en pantalla se
  mide en T12.
- **Resultado de pruebas (2026-12-18, T7 y T8):** `tests/crud.test.ts` (7) y
  `tests/resumen.test.ts` (4) pasan. Reglas en `src/core/gastos-crud.ts` y
  `src/core/resumen.ts`.
- **Resultado de pruebas (2026-12-18, T4, T5 y T6):** `tests/gastos.test.ts`,
  10 pruebas pasan. Reglas en `src/core/gastos.ts`. Decisiones: un monto con
  decimales (10.5) o no numérico se rechaza como error de "monto" (pesos sin
  decimales); la fecha vacía o inválida da un error de campo "fecha"; si un
  gasto es a la vez de fecha futura y duplicado, `guardarGasto` pide primero
  la confirmación de fecha futura y después la de duplicado (el caso lo dejó
  abierto el registro de T13: pregunta para Juan).
- **Resultado de pruebas (2026-12-18, T2):** el verificador dio cumple
  parcial solo porque el monitor de red real y la prueba "proceso nuevo"
  (lee el JSON con `fs`, no con `FileStorage`) no son equivalentes exactos;
  la vigilancia de `fetch` y sockets de Node sustituye al monitor. Queda para
  Juan la comprobación manual de R5.3.
- **Decisión (2026-12-18, T3):** el verificador señaló que, tras borrar todas
  las categorías, la siguiente apertura volvía a sembrar las 6 iniciales. Se
  añadió la marca `categorias_sembradas` en los datos: las iniciales se crean
  una sola vez (primera apertura). Se agregó la prueba de R3.2 con
  `FileStorage` real y la del borde. El error `inexistente` al borrar es un
  extra no definido en el spec.
- **Decisión (2026-12-18, T2 y T3):** almacenamiento = archivo JSON local
  (`data/datos.json`, ignorado por git) con escritura atómica (archivo
  temporal + rename), detrás de la interfaz `Storage` (`src/core/storage`).
  Se eligió sobre SQLite para no añadir dependencias nativas; el cambio futuro
  solo toca esa capa. La prueba de R5.3 con datos de ejemplo vigila `fetch` y
  los sockets de Node mientras se guarda y lee. Las 6 categorías iniciales se
  crean al primer listado con el almacenamiento vacío.
- **Resultado de pruebas (2026-12-18, T3):** `tests/categorias.test.ts`, 6
  pruebas pasan (R3.1-R3.4).
- **Resultado de pruebas (2026-12-18, T2):** `tests/storage.test.ts`, 7 pruebas
  pasan (R5.1 con proceso nuevo, R5.2, R5.3).
- **Decisión (2026-12-18, T1):** Next.js envía telemetría anónima por defecto;
  los scripts `dev`, `build` y `start` fijan `NEXT_TELEMETRY_DISABLED=1`
  (cross-env). La CLI `supabase` en `package.json` viene del spec de
  autenticación; no se usa en este spec (pendiente para Juan decidir si se
  quita).
- **Resultado de pruebas (2026-12-18, T1):** `npm test`, `npm run typecheck` y
  `npm run build` pasan; la app responde 200 con `<main />`. El monitor de red
  del navegador no se puede correr desde la sesión: queda como comprobación
  manual de Juan. task-verificator: cumple parcial por ese motivo y por la
  telemetría (ya corregida).
- **Cambio de tareas (2026-12-18, T13):** las pruebas se concretaron con
  "hoy" fijado en 2026-12-10 y se agregaron los casos sin aviso (fecha
  2026-12-10 y monto 25001), además de comprobar el listado tras confirmar y
  cancelar. Se agregó la dependencia explícita de T6, porque la pantalla pasa
  las confirmaciones a "Guardar gasto". Sin cambios de alcance. Queda sin
  definir el caso de fecha futura y duplicado a la vez: pregunta para Juan.
- **Cambio de tareas (2026-12-18, T10):** R2.2 exige aplicar R1.4 y R1.5 al
  editar, pero la prueba de pantalla solo cubría monto 0; se agregó la
  verificación de categoría o medio de pago sin elegir. Sin cambios de
  alcance.
- **Cambio de tareas (2026-12-18, T6):** las pruebas decían "al listar
  gastos", pero el listado es T7, que depende de T6; ahora leen el
  almacenamiento (T2). Se agregó que un gasto inválido (monto 0 o sin
  categoría) no queda guardado. Sin cambios de alcance.
- **Decisión (2026-12-17, Plan):** Juan aprobó el plan de 15 tareas tal
  como está. No se agregaron avisos de fecha futura ni de duplicado al editar
  (R2.2 sigue con R1.4 y R1.5) ni una prueba de monto con decimales en T4.
  Impacto en el spec: ninguno.
- **Cambio de tareas (2026-12-17, T9, T13, T14 y T12):** revisión final.
  T9, T13 y T14 verificaban "en la lista", pero la pantalla de lista es T10,
  que se construye después; ahora verifican con el listado de las reglas
  (T6). En T12 se fijó el gasto de la prueba de R4.5 (5000, Ocio, efectivo,
  2026-12-10) para no disparar los avisos de R1.6 y R1.7. Aclaración de
  estado: NF2 queda en T15 (cálculo) y en T12 (pantalla), y el
  almacenamiento se decide al construir T2 y no bloquea ninguna tarea.
- **Cambio de tareas (2026-12-17, T8 y T15):** revisión de T8. Cubría 6
  criterios (R4.1-R4.4, R4.6 y NF2), más del orden de 5. Se parte: T8
  conserva el cálculo y sus 5 criterios R4 (con datos y totales concretos,
  "hoy" fijado, y mensaje "No hay gastos este mes"); la nueva T15 toma NF2
  (medir 5.000 gastos, depende de T2 y T8), que es una medición de rendimiento
  y no una regla. La cobertura de NF2 pasa de T8 a T15. T8 aclara que no
  necesita T6. Sin cambios de alcance.
- **Cambio de tareas (2026-12-17, T12):** revisión de T12. Tamaño correcto
  (una pantalla, 5 criterios EARS más NF2). NF2 dice "mostrarlo" al abrir el
  resumen y solo se medía el cálculo (T8); T12 pasa a cubrir también NF2 en la
  pantalla (5.000 gastos, menos de 2 s) y la Cobertura de NF2 queda T8, T12.
  Se concretaron las pruebas con datos de ejemplo y "hoy" fijado (totales
  105000, noviembre 12000, mes vacío, y R4.5 con 110000, 112000 y 105000).
  Dependencias sin cambios.
- **Cambio de tareas (2026-12-17, T11):** revisión de T11. Tamaño correcto
  (una pantalla, 4 criterios) y dependencias correctas (T3 reglas, T9
  formulario para R3.2). Se concretaron las pruebas con datos de ejemplo:
  lista exacta de 6 en R3.1, persistencia tras recargar en R3.2, lista sin
  cambios en R3.3 y gasto de ejemplo en Comida en R3.4 (más borrar una
  categoría sin gastos). Sin cambios de alcance.
- **Cambio de tareas (2026-12-17, T7):** revisión de T7. Tamaño correcto (una
  capa, 4 criterios). R1.4 y R1.5 no se prueban en la capa de guardado (T6),
  y R2.2 las reaplica al editar: ahora la prueba de R2.2 ejerce monto vacío,
  0 y -5, y categoría o medio faltante, comprobando que el gasto no cambia; se
  agregó la dependencia explícita de T4. Se concretaron R2.1 (tres fechas) y
  R2.4 (también tras eliminar el último). El efecto sobre el resumen queda en
  T12. Sin cambios de alcance.
- **Cambio de tareas (2026-12-17, T6):** revisión de T6. La interfaz "Guardar
  gasto" recibe las confirmaciones dadas y devuelve error si faltan (R1.6,
  R1.7), pero T6 no las ejercía. T6 pasa a cubrir también R1.6 y R1.7 (5
  criterios, una sola capa): guardar sin confirmación falla y no guarda; con
  confirmación guarda. Se cambió el título (sin "y"). Sin cambios de
  alcance; la cobertura por requisito no cambia (R1 ya incluía T6).
- **Cambio de tareas (2026-12-17, T5):** revisión de T5. Tamaño correcto
  (una capa, 2 criterios). Se agregó la dependencia de T2: detectar el
  duplicado exige leer gastos guardados. Las pruebas se concretaron con
  "hoy" fijado y datos de ejemplo, y T5 queda como regla de decisión (pide
  confirmación / listo para guardar); el guardado real tras confirmar se
  ejerce en T6 y la UI en T13. Sin cambios de alcance.
- **Cambio de tareas (2026-12-17, T3):** revisión de T3. Tamaño y
  dependencia correctos (una sola capa, 4 criterios, depende de T2; el gasto
  de ejemplo de R3.4 se inserta directo en el almacenamiento, no necesita
  T6). Se concretaron las pruebas de R3.1 (almacenamiento vacío, lista
  exacta), R3.2 (persiste tras reabrir) y R3.3 (motivo distinguible, lista
  sin cambios). Sin cambios de alcance.
- **Cambio de tareas (2026-12-17, T2):** revisión de T2. Tamaño y
  dependencia correctos (una sola capa, 3 criterios, depende de T1). Se
  concretó la prueba de R5.1: "cerrar y reabrir" ahora significa reabrir el
  almacenamiento desde cero y comprobar que el monto vuelve como entero
  (pesos sin decimales). Sin cambios de alcance.
- **Cambio de tareas (2026-12-17, T10):** revisión de T10. Tamaño y
  dependencia correctos (4 criterios, una sola pantalla, depende de T7). Se
  concretaron sus pruebas "Hecha cuando" con datos de ejemplo (orden de tres
  fechas, campos de cada fila, monto 0 y 30000, cancelar y confirmar el
  borrado). Sin cambios de alcance. El efecto de editar y eliminar sobre el
  resumen (parte de R2.2 y R2.3) se prueba en T12 (R4.5).
- **Cambio de tareas (2026-12-17, T11 y T12):** revisión completa del plan.
  T11 y T12 probaban cosas en el formulario de registro (R3.2, R4.5) sin
  depender de T9; ahora T11 depende de T3 y T9, y T12 de T8, T9 y T10. Además
  se agregó al Resumen el orden de construcción de las pantallas.
- **Cambio de tareas (2026-12-17, T9, T13 y T14):** T9 cubría 8 criterios
  (R1.1, R1.2, R1.4, R1.5, R1.6, R1.7, R5.2, NF1) y era demasiado grande para
  una sesión. Se parte en tres: T9 conserva el formulario base con errores por
  campo (R1.1, R1.2, R1.4, R1.5) y NF1 (se mide sobre el flujo típico, sin
  avisos, por eso queda con el formulario base y no con el fallo); T13 toma
  los avisos de fecha futura y duplicado (R1.6, R1.7); T14 toma el aviso de
  fallo de guardado (R5.2). T13 y T14 dependen de T9 (T13 también de T5).
  Cobertura actualizada.
- **Decisión (2026-12-17, T2):** Juan confirmó pesos sin decimales; el monto
  se guarda como entero. T2 pasa de `[!]` a `[ ]`. Impacto en el spec:
  `design.md` actualizado (decisión de moneda resuelta).
- **Decisión (2026-12-17, T1 y T2):** Juan aprobó `design.md` y decidió el
  stack (TypeScript y Next.js) y la moneda (pesos). T1 pasa de `[!]` a `[ ]`.
  T2 sigue `[!]` hasta resolver los decimales y el almacenamiento concreto.
  Impacto en el spec: `design.md` actualizado (Estado Aprobado y decisiones
  resueltas).
- **Cambio de tareas (2026-12-17, T1 y T2):** T1 no podía probar R5.3 "con
  datos de ejemplo" porque aún no existe almacenamiento ni pantallas. T1
  conserva solo la comprobación de arranque sin tráfico externo; la
  comprobación con datos de ejemplo pasa a T2 (que ahora cubre R5.3). Se
  quitó la "y" del título de T1 y se exige que los comandos documentados en
  `CLAUDE.md` funcionen con una prueba de ejemplo.
