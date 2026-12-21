# Reporte E2E: Registro de gastos
Fecha: 2026-12-21 · Vuelta 1 · Comando: `npx playwright test e2e/registro-de-gastos.spec.ts` (repetido una vez, mismo resultado)

## Resumen
3 casos: 0 pasan, 3 fallan, 0 no verificables.
Los 3 fallos tienen una causa raiz comun: la precondicion del plan ("cada cuenta nueva parte con categorias iniciales y sin gastos") es falsa. La app guarda los datos en el almacenamiento local unico (diseno: un solo usuario, sin aislamiento por cuenta; `src/` no filtra por usuario, solo `proxy.ts` y `AuthForm` usan Supabase para la sesion). Una cuenta recien registrada ve los datos acumulados de la base local: 8+ gastos, categorias extra ("ASDF", "Comida de prueba") y total del mes 360155. Registro y login funcionan; el problema es el aislamiento de datos y no el flujo.

## Caso 1 - Happy path: registrar un gasto y verlo en la lista y en el resumen: FALLA
- Que paso: `expect(locator).toContainText(expected) failed` en `e2e/registro-de-gastos.spec.ts:28`. La lista de categorias recibida: "Hogar Borrar Salud Borrar Ocio Borrar Otros Borrar ASDF Borrar Comida Borrar Transporte Borrar Comida de prueba Borrar". Ademas, `toContainText` con arreglo exige el mismo orden y cantidad de elementos, asi que aun sin datos extra fallaria por el orden (Hogar primero, no Comida). Los pasos posteriores (fecha, filas, total 105000) no se ejecutaron. El snapshot muestra gastos previos y total 360155, por lo que `filas.toHaveCount(2)` y `total = 105000` tambien fallarian.
- Causa: test mal (precondicion de datos limpios y asercion de orden) con un posible hueco del spec (ver Caso 3 y Siguiente paso). El snapshot muestra la fecha de hoy `2026-12-21` en las filas, consistente con la suposicion de "hoy" en zona local; no se pudo confirmar el campo Fecha porque el caso se detuvo antes.
- Accion recomendada: cambiar test. (a) En `e2e/registro-de-gastos.spec.ts` usar un aislamiento real de datos (ver Siguiente paso) o aserciones relativas (delta del total, fila nueva) en lugar de absolutas. (b) Cambiar la asercion de categorias a una por categoria: `for (const c of [...]) await expect(categorias).toContainText(c)`, o `getByRole("listitem").filter({hasText: c})`.
- Requisito: R1.1, R1.2, R2.1, R3.1, R4.1, R4.2, R4.5, R4.6

## Caso 2 - Fallido: monto invalido y campos sin elegir: FALLA
- Que paso: `expect(locator).toBeVisible() failed`, Locator `getByText('Registra tu primer gasto')`, "element(s) not found" en `:88`. Los avisos de monto, categoria y medio de pago (pasos previos) pasaron: la validacion R1.4/R1.5 funciona. Falla solo la comprobacion final de "lista vacia / total 0" porque la cuenta ya ve gastos de otros datos.
- Causa: test mal (precondicion de datos limpios). La app cumple R1.4 y R1.5 hasta donde se verifico. Nota: el snapshot muestra un gasto de `5` en Hogar del 21-12 (posible resto de una corrida previa o del caso con monto invalido); conviene que Juan/verify-implementation confirme que "-5" o "0" no se guardo, ya que seria un incumplimiento de R1.4. No se puede afirmar con esta evidencia (la base tiene datos de corridas anteriores).
- Accion recomendada: cambiar test: reemplazar la asercion final por "el numero de filas de la lista y el total no cambian" (leer antes y despues) y no depender de "Registra tu primer gasto". Aparte, revisar si el gasto `5 / Hogar / Efectivo` proviene de un test anterior o de un bug.
- Requisito: R1.4, R1.5

## Caso 3 - Fallido: no se puede borrar una categoria con gastos ni crear una repetida: FALLA
- Que paso: `locator.click: Error: strict mode violation: getByRole('button', { name: 'Borrar Comida' }) resolved to 2 elements: 1) <button aria-label="Borrar Comida"> 2) <button aria-label="Borrar Comida de prueba">` en `:100`. Primer paso del caso donde se ve el efecto; el resto no se ejecuto.
- Causa: test mal (selector sin `exact: true`), agravado por los datos persistentes ("Comida de prueba").
- Accion recomendada: cambiar test: `getByRole("button", { name: "Borrar Comida", exact: true })` y lo mismo para "Borrar Ocio". Ojo: "Borrar Ocio" tambien podria borrar una categoria que ya tenga gastos en el almacen compartido (hay gasto de Ocio 18500), lo que haria fallar el ultimo paso; necesita datos aislados o crear una categoria propia sin gastos para ese paso.
- Requisito: R3.3, R3.4

## Supuestos del generador revisados
- Orden de dos gastos con la misma fecha: no se pudo verificar (el caso 1 se detuvo antes). En el snapshot, el gasto `5` (21-12) aparece despues del `25000` (21-12) que fue creado antes: el orden entre misma fecha no es "ultimo creado primero". Hueco del spec: R2.1 dice "mas reciente primero" sin definir el desempate. Consultar a Juan; mientras tanto el test deberia crear los gastos con fechas distintas.
- "Hoy" en zona local: coincide en esta corrida (2026-12-21); riesgo solo cerca de medianoche UTC.
- `getByText` de errores (strict mode): en el caso 2 los avisos se encontraron sin violacion de strict mode.
- `data-testid="total"`: existe en `ResumenMes.tsx` (`<strong data-testid="total">`); funciona. El texto es solo el numero (sin `$`), correcto para `toHaveText("105000")`.

## Siguiente paso
Para verify-implementation:
1. Regenerar los tests (generate-tests) con estas correcciones: `exact: true` en los botones Borrar, aserciones por categoria (sin orden), y manejo de datos compartidos. La precondicion del plan (cuenta nueva = datos vacios) debe cambiarse en `e2e-test-plan.md`.
2. Decision necesaria de Juan (hueco entre specs): la app es de un solo usuario y el almacen local no se separa por cuenta de Supabase. Para E2E repetibles hace falta una de estas: (a) limpiar o apuntar `data/` a una carpeta temporal al levantar el servidor de pruebas (en `playwright.config.ts`, como ya hace `verificar:red`), o (b) aislar datos por usuario. La opcion (a) es la mas simple y no cambia el codigo de la app.
3. No hay evidencia todavia de fallos de codigo en R1.4/R1.5; falta correr de nuevo con datos limpios para confirmar. Verificar tambien el origen del gasto `5 / Hogar`.
4. No parar: hay una segunda vuelta posible tras regenerar los tests.

---

# Vuelta 2
Fecha: 2026-12-21 · Vuelta 2 · Comando: `npx playwright test e2e/registro-de-gastos.spec.ts` (servidor propio en puerto 3100, `FINANZAS_DATA_FILE` temporal, Supabase local arriba)

## Resumen
3 casos: 1 pasa, 1 falla, 1 no se ejecuto (modo `serial`: tras el fallo del caso 2, el caso 3 queda omitido). 0 no verificables por entorno.
Con datos limpios la causa raiz de la vuelta 1 desaparecio: el caso 1 pasa completo y la app no muestra datos de corridas previas. El unico fallo es una condicion de carrera en el propio test.

## Caso 1 - Happy path: PASA
- Que paso: 2.8s, todas las aserciones OK (categorias por inclusion, "Registra tu primer gasto", fecha de hoy, 2 filas en orden 80000/Hogar/Crédito/hoy y 25000/Comida/Débito/dia 1, total 105000 y desgloses).
- Causa: n/a.
- Accion recomendada: ninguna.
- Requisito: R1.1, R1.2, R2.1, R3.1, R4.1, R4.2, R4.5, R4.6

## Caso 2 - Fallido: monto invalido y campos sin elegir: FALLA
- Que paso: `expect(locator).toHaveCount(expected) failed` en `e2e/registro-de-gastos.spec.ts:100`. Locator `getByRole('list', { name: 'Lista de gastos' }).getByRole('listitem')`, Expected: 0, Received: 2 (14 reintentos, 5000ms). Los pasos previos pasaron: avisos de monto vacio/0/-5, "Falta elegir la categoria" y "Falta elegir el medio de pago".
- Causa: test mal (condicion de carrera). En `:70` `filas.count()` no espera y se lee justo despues de `registrarCuenta`, antes de que la lista cargue los 2 gastos del caso 1 (el almacen es compartido por diseno): `filasAntes` = 0, y luego aparecen 2. El snapshot final muestra exactamente los 2 gastos del caso 1 (80000/Hogar y 25000/Comida) y total 105000, es decir, el mismo estado del caso 1: no se guardo nada con los intentos invalidos. La app cumple R1.4 y R1.5.
- Accion recomendada: cambiar test en `e2e/registro-de-gastos.spec.ts` lineas 70-71: esperar a que la lista y el total esten estables antes de medir, por ejemplo `await expect(total).toHaveText("105000")` o `await expect(total).not.toBeEmpty()` mas `await expect(filas.first()).toBeVisible()` si se sabe que el caso 1 corrio; o, sin depender del caso 1, usar `expect.poll` sobre `filas.count()` hasta que se estabilice. Tambien conviene que `registrarCuenta` espere el total del resumen.
- Requisito: R1.4, R1.5

## Caso 3 - Fallido: borrar categoria con gastos / crear repetida: NO VERIFICABLE (no se ejecuto)
- Que paso: omitido por `test.describe.configure({ mode: "serial" })` al fallar el caso 2. No hay evidencia de su resultado en esta vuelta.
- Causa: consecuencia del fallo del caso 2 (no es fallo propio).
- Accion recomendada: corregir el caso 2 y volver a correr. Nota: el selector ya usa `exact: true` (corregido). Revisar que "Borrar Ocio" no tenga gastos en el almacen compartido (el caso 1 y 2 no crean gastos de Ocio, asi que deberia estar libre).
- Requisito: R3.3, R3.4

## Preguntas especificas de la vuelta
- Gasto "5 / Hogar / Efectivo" de la vuelta 1: no vuelve a aparecer. Con archivo de datos limpio, la lista y el total del caso 2 contienen solo los 2 gastos del caso 1 (total 105000), y los intentos con monto vacio, 0 y -5 no guardaron nada. Conclusion: era un resto de corridas manuales previas sobre `data/`; no hay evidencia de bug en R1.4. Caso resuelto salvo que Juan recuerde haber registrado ese gasto a mano.
- Desempate de fechas iguales (hueco de R2.1): en esta vuelta el caso 1 usa fechas distintas a proposito, asi que el hueco no se manifesto y no afecta a ningun test. Sigue sin definirse en el spec (solo se vio en la vuelta 1 que el orden no era "ultimo creado primero"). No bloquea los tests actuales; es una decision pendiente de Juan solo si quiere fijar el comportamiento (por ejemplo "mismo dia: ultimo creado primero") y agregarlo al spec.

## Siguiente paso
Para verify-implementation:
1. Regenerar/corregir solo el caso 2 (generate-tests): sincronizar la lectura de `filasAntes`/`totalAntes` (ver accion arriba). No hay cambios de codigo necesarios.
2. Correr de nuevo la suite (vuelta 3) para verificar el caso 3, que aun no se ha ejecutado.
3. No parar todavia: queda una vuelta para confirmar el caso 3. Consultar a Juan opcionalmente por el desempate de R2.1.

---

# Vuelta 3
Fecha: 2026-12-21 · Vuelta 3 (ultima permitida) · Comando: `npx playwright test e2e/registro-de-gastos.spec.ts` (servidor propio en puerto 3100, datos temporales, Supabase local arriba)

## Resumen
3 casos: 3 pasan, 0 fallan, 0 no verificables. Resultado: `3 passed (12.1s)`. Es la primera vez que el caso 3 se ejecuta y pasa.

## Caso 1 - Happy path: PASA
- Que paso: 2.6s, todas las aserciones OK (sin cambios respecto a la vuelta 2).
- Causa: n/a. Accion recomendada: ninguna.
- Requisito: R1.1, R1.2, R2.1, R3.1, R4.1, R4.2, R4.5, R4.6

## Caso 2 - Fallido: monto invalido y campos sin elegir: PASA
- Que paso: 2.3s. La carrera de la vuelta 2 ya no ocurre: el test ahora espera `total` no vacio y hace `expect.poll` hasta que `filas.count()` se estabiliza antes de leer `filasAntes`. No vi el valor numerico de `filasAntes` (Playwright no lo imprime en una corrida verde); el hecho de que `toHaveCount(filasAntes)` y `total` igual a `totalAntes` pasen es consistente con que no se guardo nada. No hay evidencia de que haya vuelto a leer 0, pero tampoco la puedo descartar al 100% sin una traza.
- Causa: n/a. Accion recomendada: ninguna obligatoria. Opcional: asegurar que `filasAntes` es 2 (caso 1 en serial) con una asercion explicita, para que el "no se guardo nada" no pase de forma vacia si la lista no hubiera cargado.
- Requisito: R1.4, R1.5

## Caso 3 - Fallido: no se puede borrar categoria con gastos ni crear repetida: PASA
- Que paso: 2.2s, todos los pasos ejecutados. Se verifico: con un gasto en Comida, "Borrar Comida" (exact) muestra "Primero reasigna o borra sus gastos" y Comida sigue en la lista (R3.3); crear "comida" (repetida, sin distinguir mayusculas) muestra "Ese nombre no es valido o ya existe" y el numero de categorias no cambia; crear con nombre vacio no cambia la cantidad (R3.4); "Borrar Ocio" (sin gastos) la quita de la lista.
- Debilidad del test (no es fallo): el paso de nombre vacio comprueba `nombreInvalido` visible, pero ese mensaje ya estaba visible desde el paso de "comida", asi que esa asercion no prueba por si sola que el envio vacio genero el aviso. Lo que si prueba es que el conteo no cambia. Si se quiere rigor, en `e2e/registro-de-gastos.spec.ts` (~lineas 136-138) recargar o esperar a que el aviso desaparezca antes de crear con nombre vacio.
- Causa: n/a. Accion recomendada: ninguna obligatoria.
- Requisito: R3.3, R3.4

## Veredicto por caso
- Caso 1: PASA. Caso 2: PASA. Caso 3: PASA.

## Que queda abierto
1. Hueco del spec R2.1: desempate de gastos con la misma fecha sin definir (en la vuelta 1 el orden no fue "ultimo creado primero"). Los tests usan fechas distintas y no lo cubren. Decision de Juan si quiere fijarlo.
2. Precondicion del plan: `e2e-test-plan.md` aun dice "cada cuenta nueva parte sin gastos", falso por diseno (almacen unico sin aislamiento por usuario). Los tests ya lo manejan con archivo temporal y modo serial; conviene actualizar el plan para que coincida.
3. Dependencia de orden: los casos son `serial` y comparten datos; el caso 2 asume el estado que deja el caso 1. Correr un caso aislado con `-g` podria comportarse distinto.
4. Las dos debilidades menores de aserciones (caso 2 y caso 3) arriba, opcionales.

## Siguiente paso
Para verify-implementation: parar el ciclo de E2E de este spec; los 3 casos pasan y no hay cambios de codigo pendientes. Llevar a Juan los puntos abiertos 1 y 2 (decision sobre desempate en R2.1 y ajuste del plan). No hay una vuelta 4.
