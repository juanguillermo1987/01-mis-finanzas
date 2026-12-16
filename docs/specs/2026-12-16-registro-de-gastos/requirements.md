# Requisitos: Registro de gastos

> Estado: Aprobado
> Fecha: 2026-12-16

## Introducción

App personal para que Juan registre sus gastos de forma manual y rápida,
indicando con qué medio pagó (efectivo, tarjeta débito o tarjeta crédito), y
vea cuánto gastó en el mes por categoría y por medio de pago. Resuelve el
problema de no saber en qué se va la plata cuando se paga con varios medios y
no hay un único extracto que lo muestre. Es de uso personal, un solo usuario.

## Alcance

**Incluye:**
- Registrar, ver, editar y eliminar gastos.
- Elegir categoría y medio de pago en cada gasto.
- Resumen mensual por categoría y por medio de pago.
- Guardar los datos para que no se pierdan al cerrar la app.

**No incluye (por ahora):**
- Importar extractos del banco.
- Más de un usuario.
- Presupuestos o metas de ahorro.
- Cuotas, intereses y deuda de la tarjeta de crédito.
- Registrar ingresos, saldos de cuentas o el pago de la tarjeta de crédito.

## Supuestos

> Cosas que se asumieron al redactar. Corrígelas si alguna está mal.

- **(Propuesta mía)** La primera versión deja fuera cuotas y deuda del crédito:
  una compra con crédito se registra completa, el día que se hace.
- **(Propuesta mía)** El resumen es por categoría y por medio de pago, de un
  mes a la vez.
- **(Propuesta mía)** Se usa una sola moneda, sin conversión.
- **(Propuesta mía)** Hay una lista de categorías inicial (por ejemplo
  Comida, Transporte, Hogar, Salud, Ocio, Otros) que Juan puede ampliar.
- **(Propuesta mía)** Como el pago de la tarjeta de crédito no se registra en
  esta versión, no hay riesgo de contar dos veces la misma compra.
- **(Decisión de Juan)** Captura manual; medios de pago: efectivo, débito y
  crédito.

## Glosario

- **Gasto**: una compra o pago hecho en una fecha, por un monto, con un medio
  de pago y una categoría.
- **Medio de pago**: efectivo, tarjeta débito o tarjeta crédito.

## Requisitos

### R1. Registrar un gasto

**Historia de usuario:** Como Juan, quiero registrar un gasto con pocos
pasos, para que anotar no se vuelva una carga y lo siga haciendo.

**Criterios de aceptación**

1. R1.1 WHEN Juan ingresa monto, categoría y medio de pago y confirma
   THE SYSTEM SHALL guardar el gasto y mostrarlo en la lista de gastos.
2. R1.2 WHEN Juan abre la pantalla de registro
   THE SYSTEM SHALL proponer la fecha de hoy y permitir cambiarla.
3. R1.3 WHEN Juan registra un gasto con medio de pago crédito
   THE SYSTEM SHALL contarlo como gasto en la fecha de la compra, por el monto
   completo.
4. R1.4 WHEN Juan intenta guardar un gasto con monto vacío, cero o negativo
   THE SYSTEM SHALL rechazar el registro y mostrar el error junto al campo
   "monto".
5. R1.5 WHEN Juan intenta guardar un gasto sin categoría o sin medio de pago
   THE SYSTEM SHALL rechazar el registro y indicar qué campo falta.
6. R1.6 WHEN Juan ingresa una fecha futura
   THE SYSTEM SHALL pedirle confirmación antes de guardar el gasto.
7. R1.7 WHEN Juan registra un gasto con los mismos monto, fecha, categoría y
   medio de pago que uno ya guardado
   THE SYSTEM SHALL avisarle del posible duplicado y permitirle guardar de
   todos modos o cancelar.

### R2. Ver, editar y eliminar gastos

**Historia de usuario:** Como Juan, quiero corregir o borrar un gasto mal
anotado, para que mis totales sean confiables.

**Criterios de aceptación**

1. R2.1 WHEN Juan abre la lista de gastos
   THE SYSTEM SHALL mostrarlos ordenados del más reciente al más antiguo, con
   fecha, monto, categoría y medio de pago.
2. R2.2 WHEN Juan edita un gasto y confirma
   THE SYSTEM SHALL aplicar las mismas validaciones que al registrarlo
   (R1.4 y R1.5) y actualizar la lista y el resumen.
3. R2.3 WHEN Juan elimina un gasto
   THE SYSTEM SHALL pedir confirmación y, si la recibe, quitarlo de la lista y
   del resumen.
4. R2.4 WHEN no hay gastos registrados
   THE SYSTEM SHALL mostrar la lista vacía con un mensaje que invite a
   registrar el primero.

### R3. Gestionar categorías

**Historia de usuario:** Como Juan, quiero agregar mis propias categorías,
para que el resumen refleje cómo yo pienso mis gastos.

**Criterios de aceptación**

1. R3.1 WHEN Juan abre la app por primera vez
   THE SYSTEM SHALL ofrecer la lista de categorías inicial.
2. R3.2 WHEN Juan crea una categoría con un nombre válido
   THE SYSTEM SHALL guardarla y ofrecerla al registrar gastos.
3. R3.3 WHEN Juan crea una categoría con un nombre vacío o igual a una que ya
   existe (sin distinguir mayúsculas)
   THE SYSTEM SHALL rechazarla y explicar el motivo.
4. R3.4 WHEN Juan intenta eliminar una categoría que tiene gastos
   THE SYSTEM SHALL impedirlo e informar que primero debe reasignar o borrar
   esos gastos.

### R4. Resumen mensual

**Historia de usuario:** Como Juan, quiero ver cuánto gasté en el mes por
categoría y por medio de pago, para saber en qué se me va la plata.

**Criterios de aceptación**

1. R4.1 WHEN Juan abre el resumen
   THE SYSTEM SHALL mostrar el mes actual con el total gastado.
2. R4.2 WHEN se muestra un mes
   THE SYSTEM SHALL mostrar el total por categoría y el total por medio de
   pago.
3. R4.3 WHEN Juan elige otro mes
   THE SYSTEM SHALL mostrar el resumen de ese mes.
4. R4.4 WHEN el mes no tiene gastos
   THE SYSTEM SHALL mostrar total cero y un mensaje de que no hay gastos.
5. R4.5 WHEN Juan agrega, edita o elimina un gasto
   THE SYSTEM SHALL reflejar el cambio en el resumen sin que Juan tenga que
   hacer nada más.
6. R4.6 WHEN se muestra un mes
   THE SYSTEM SHALL cumplir que la suma por categoría y la suma por medio de
   pago sean iguales al total del mes.

### R5. Conservar los datos

**Historia de usuario:** Como Juan, quiero que mis gastos sigan ahí cuando
cierro y vuelvo a abrir la app, para no perder lo que anoté.

**Criterios de aceptación**

1. R5.1 WHEN Juan cierra y vuelve a abrir la app
   THE SYSTEM SHALL mostrar todos los gastos y categorías guardados.
2. R5.2 WHEN falla el guardado de un gasto
   THE SYSTEM SHALL avisar a Juan que no se guardó y conservar lo que
   escribió para reintentar.
3. R5.3 WHEN Juan usa la app
   THE SYSTEM SHALL guardar sus datos solo en su equipo o cuenta personal, sin
   enviarlos a servicios externos.

## Requisitos no funcionales

- **NF1.** WHEN Juan registra un gasto típico (monto, categoría y medio de
  pago)
  THE SYSTEM SHALL permitirlo en no más de 10 segundos y 4 interacciones
  (toques o teclas de selección), sin contar escribir el monto.
- **NF2.** WHEN Juan abre el resumen con hasta 5.000 gastos guardados
  THE SYSTEM SHALL mostrarlo en menos de 2 segundos.

## Preguntas abiertas

- ¿En qué moneda manejas tus gastos y cuántos decimales necesitas?
- ¿Dónde la usarás: en el computador, el celular o ambos? Afecta el diseño,
  no los requisitos.
- ¿Quieres poder exportar tus gastos (por ejemplo a Excel) más adelante?
- Las cuotas y la deuda del crédito quedan fuera: ¿te sirve así para empezar?
