# Requisitos: Autenticación con correo y contraseña

> Estado: Aprobado
> Fecha: 2026-12-17

## Introducción

Para que la app de finanzas personales sepa quién la está usando, las personas
deben poder crear una cuenta, iniciar sesión y cerrar sesión con su correo y
una contraseña. Las pantallas que no son de acceso quedan protegidas: sin
sesión iniciada no se puede entrar a ellas. Esta feature es la puerta de
entrada de la app; los datos de gastos se construyen después, sobre ella.

## Alcance

**Incluye:**
- Crear una cuenta con correo y contraseña (registro abierto).
- Iniciar sesión y cerrar sesión.
- Proteger las pantallas de la app: sin sesión, se redirige a iniciar sesión.
- Mensajes de error claros, en español.
- Una pantalla de inicio mínima, solo como destino después de entrar.
- Dejar la base de datos local lista y funcionando en el equipo de Juan, que
  es lo mínimo para que exista la autenticación (el detalle va en `design.md`).

**No incluye (por ahora):**
- Recuperar o cambiar la contraseña.
- Entrar con Google u otros servicios externos.
- Confirmar el correo por mensaje en el entorno local.
- Tablas de gastos y cualquier regla para que cada persona vea solo sus
  propios datos; eso va en el spec de registro de gastos.
- Publicar la app en internet.

## Supuestos

> Cosas que se asumieron al redactar. Corrígelas si alguna está mal.

- **(Decisión de Juan)** Se entra con correo y contraseña, el registro es
  abierto (cualquiera puede crear una cuenta) y todo corre en local.
- **(Decisión de Juan)** En el entorno local no se pide confirmar el correo:
  la cuenta queda lista al crearla.
- **(Propuesta mía)** La contraseña debe tener al menos 8 caracteres. No se
  exigen mayúsculas ni símbolos.
- **(Propuesta mía)** Los correos se comparan sin distinguir mayúsculas de
  minúsculas: `Ana@ejemplo.com` y `ana@ejemplo.com` son la misma cuenta.
- **(Propuesta mía)** Al crear la cuenta, la persona queda con la sesión
  iniciada y llega a la pantalla de inicio, sin tener que entrar de nuevo.
- **(Propuesta mía)** La sesión se mantiene al recargar la página o cerrar y
  abrir el navegador, hasta que la persona cierra sesión o la sesión vence.
- **(Propuesta mía)** Al iniciar sesión con datos incorrectos, el mensaje no
  dice si falló el correo o la contraseña, para no revelar qué correos
  existen.
- **(Propuesta mía)** La pantalla de inicio es solo un saludo con el correo de
  la persona y el botón de cerrar sesión; el contenido real llega con las
  siguientes features.

## Glosario

- **Sesión**: el estado de "ya entré": mientras dura, la app reconoce a la
  persona sin pedirle la contraseña en cada pantalla.
- **Pantalla protegida**: cualquier pantalla de la app que no sea la de
  iniciar sesión ni la de crear cuenta.

## Requisitos

### R1. Crear una cuenta

**Historia de usuario:** Como persona nueva, quiero crear una cuenta con mi
correo y una contraseña, para poder usar la app.

**Criterios de aceptación**

1. R1.1 WHEN una persona envía el formulario de crear cuenta con un correo
   válido que no está registrado y una contraseña de al menos 8 caracteres
   THE SYSTEM SHALL crear la cuenta, iniciar su sesión y llevarla a la
   pantalla de inicio.
2. R1.2 WHEN una persona envía el formulario de crear cuenta con un correo que
   ya está registrado
   THE SYSTEM SHALL no crear una cuenta nueva y mostrar un mensaje que
   indique que ese correo ya tiene una cuenta.
3. R1.3 WHEN una persona envía el formulario de crear cuenta con una
   contraseña de menos de 8 caracteres
   THE SYSTEM SHALL no crear la cuenta y mostrar un mensaje que indique el
   mínimo de 8 caracteres.
4. R1.4 WHEN una persona envía el formulario de crear cuenta con el correo o
   la contraseña vacíos, o con un correo que no tiene formato de correo
   THE SYSTEM SHALL no crear la cuenta y mostrar el error junto al campo
   afectado.

### R2. Iniciar sesión

**Historia de usuario:** Como persona con cuenta, quiero iniciar sesión con mi
correo y mi contraseña, para entrar a la app.

**Criterios de aceptación**

1. R2.1 WHEN una persona envía el formulario de iniciar sesión con el correo y
   la contraseña de una cuenta existente
   THE SYSTEM SHALL iniciar su sesión y llevarla a la pantalla de inicio.
2. R2.2 WHEN una persona envía el formulario de iniciar sesión con un correo
   que no existe o con una contraseña incorrecta
   THE SYSTEM SHALL no iniciar sesión y mostrar un mensaje de "correo o
   contraseña incorrectos" que no indique cuál de los dos falló.
3. R2.3 WHEN una persona envía el formulario de iniciar sesión con el correo o
   la contraseña vacíos
   THE SYSTEM SHALL no intentar iniciar sesión y mostrar el error junto al
   campo vacío.

### R3. Cerrar sesión

**Historia de usuario:** Como persona con sesión iniciada, quiero cerrar mi
sesión, para que nadie más use mi cuenta desde este equipo.

**Criterios de aceptación**

1. R3.1 WHEN una persona con sesión iniciada pulsa "Cerrar sesión"
   THE SYSTEM SHALL terminar su sesión y llevarla a la pantalla de iniciar
   sesión.
2. R3.2 WHEN una persona ha cerrado sesión y vuelve atrás o abre de nuevo una
   pantalla protegida
   THE SYSTEM SHALL llevarla a la pantalla de iniciar sesión, sin mostrar el
   contenido protegido.

### R4. Acceso a las pantallas protegidas

**Historia de usuario:** Como dueño de la app, quiero que solo se pueda entrar
a las pantallas con una sesión iniciada, para que mis datos no queden a la
vista de cualquiera.

**Criterios de aceptación**

1. R4.1 WHEN una persona sin sesión iniciada abre cualquier pantalla protegida
   THE SYSTEM SHALL llevarla a la pantalla de iniciar sesión sin mostrar el
   contenido protegido.
2. R4.2 WHEN una persona con sesión iniciada abre la pantalla de iniciar
   sesión o la de crear cuenta
   THE SYSTEM SHALL llevarla a la pantalla de inicio.
3. R4.3 WHEN una persona con sesión iniciada recarga la página o cierra y abre
   de nuevo el navegador
   THE SYSTEM SHALL mantener su sesión, sin pedirle la contraseña.
4. R4.4 WHEN la sesión de una persona vence mientras usa la app
   THE SYSTEM SHALL llevarla a la pantalla de iniciar sesión en su siguiente
   acción.

### R5. Fallos del servicio de autenticación

**Historia de usuario:** Como persona que usa la app, quiero saber cuándo no se
pudo completar el acceso por un fallo y no por mis datos, para no pensar que
escribí mal la contraseña.

**Criterios de aceptación**

1. R5.1 WHEN el servicio de autenticación no responde al crear una cuenta o al
   iniciar sesión
   THE SYSTEM SHALL mostrar un mensaje que diga que no se pudo conectar y que
   se intente de nuevo, sin culpar a los datos escritos.
2. R5.2 WHEN ocurre el fallo de R5.1
   THE SYSTEM SHALL conservar el correo escrito en el formulario y borrar la
   contraseña.

## Requisitos no funcionales

- **NF1.** WHEN una persona escribe su contraseña en cualquier formulario
  THE SYSTEM SHALL mostrarla oculta y no incluirla nunca en la dirección de la
  página.
- **NF2.** WHEN la app muestra cualquier texto de esta feature (etiquetas,
  botones, mensajes de error y avisos)
  THE SYSTEM SHALL mostrarlo en español.

## Preguntas abiertas

- Ninguna.
