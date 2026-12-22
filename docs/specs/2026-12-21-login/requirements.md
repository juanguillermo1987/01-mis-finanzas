# Requisitos: Login

> Estado: Aprobado
> Fecha: 2026-12-21

## Introducción

Hoy cualquiera que abra la app en el equipo de Juan ve sus gastos. Esta
feature agrega una puerta de entrada: crear una cuenta con correo y
contraseña, iniciar sesión, cerrar sesión y no poder ver ninguna pantalla de la
app sin haber entrado. Es para uso personal; la app sigue corriendo en el
equipo de Juan.

## Alcance

**Incluye:**
- Crear una cuenta con correo y contraseña.
- Iniciar y cerrar sesión.
- Proteger todas las pantallas de la app: sin sesión no se ven.
- Mantener la sesión al recargar o volver a abrir el navegador.
- Mensajes de error claros en español.

**No incluye (por ahora):**
- Que cada cuenta vea solo sus propios gastos (hoy todas las cuentas ven los
  mismos datos; ver "Preguntas abiertas").
- Recuperar la contraseña olvidada, cambiar la contraseña o cambiar el correo.
- Confirmar el correo con un enlace enviado por email.
- Iniciar sesión con Google u otros servicios.
- Bloqueo por intentos fallidos, roles o permisos.

## Supuestos

> Cosas que se asumieron al redactar. Corrígelas si alguna está mal.

- **(Decisión de Juan)** El servicio de autenticación corre en su propio
  equipo ("Supabase local"); no se usa ningún servicio en la nube.
- **(Propuesta mía)** Crear una cuenta deja la sesión iniciada: no hace falta
  entrar de nuevo justo después.
- **(Propuesta mía)** La contraseña necesita al menos 8 caracteres. No se
  exigen mayúsculas ni símbolos.
- **(Propuesta mía)** El correo no distingue mayúsculas de minúsculas:
  `Ana@ejemplo.com` y `ana@ejemplo.com` son la misma cuenta.
- **(Propuesta mía)** Al iniciar sesión se muestra el mismo mensaje si el
  correo no existe o si la contraseña es incorrecta, para no revelar qué
  correos tienen cuenta.
- **(Propuesta mía)** Una sesión dura lo que dure por defecto el servicio de
  autenticación; no se fija un tiempo propio.

## Glosario

- **Sesión**: el estado de "ya entré": mientras dure, la app no vuelve a
  pedir correo y contraseña.
- **Pantalla protegida**: cualquier pantalla de la app que no sea la de
  iniciar sesión o la de crear cuenta.

## Requisitos

### R1. Crear una cuenta

**Historia de usuario:** Como Juan, quiero crear una cuenta con mi correo y una
contraseña, para poder entrar a la app.

**Criterios de aceptación**

1. R1.1 WHEN Juan envía un correo válido y una contraseña de 8 o más
   caracteres
   THE SYSTEM SHALL crear la cuenta, iniciar la sesión y llevarlo a la pantalla
   de inicio.
2. R1.2 WHEN Juan intenta crear una cuenta con un correo que ya tiene cuenta
   THE SYSTEM SHALL no crear otra, mostrar "Ese correo ya tiene una cuenta.
   Inicia sesión." y conservar el correo escrito.
3. R1.3 WHEN Juan envía una contraseña de menos de 8 caracteres
   THE SYSTEM SHALL rechazar el registro y mostrar "La contraseña debe tener al
   menos 8 caracteres." junto al campo de contraseña.
4. R1.4 WHEN Juan envía el correo vacío, la contraseña vacía o un correo sin
   formato de correo
   THE SYSTEM SHALL rechazar el registro y mostrar el error junto al campo
   afectado: "Escribe tu correo.", "Escribe tu contraseña." o "Escribe un
   correo válido.".

### R2. Iniciar sesión

**Historia de usuario:** Como Juan, quiero entrar con mi correo y contraseña,
para ver y registrar mis gastos.

**Criterios de aceptación**

1. R2.1 WHEN Juan envía el correo y la contraseña de una cuenta existente
   THE SYSTEM SHALL iniciar la sesión y llevarlo a la pantalla de inicio.
2. R2.2 WHEN Juan envía un correo que no tiene cuenta o una contraseña
   incorrecta
   THE SYSTEM SHALL no iniciar la sesión y mostrar el mismo mensaje en ambos
   casos: "Correo o contraseña incorrectos.".
3. R2.3 WHEN Juan envía el correo vacío o la contraseña vacía
   THE SYSTEM SHALL no iniciar la sesión y mostrar "Escribe tu correo." o
   "Escribe tu contraseña." junto al campo vacío.

### R3. Cerrar sesión

**Historia de usuario:** Como Juan, quiero cerrar sesión, para que nadie más
vea mis gastos si dejo el equipo abierto.

**Criterios de aceptación**

1. R3.1 WHEN Juan tiene la sesión iniciada y abre la pantalla de inicio
   THE SYSTEM SHALL mostrar el correo con el que entró ("Hola, <correo>") y un
   botón "Cerrar sesión".
2. R3.2 WHEN Juan pulsa "Cerrar sesión"
   THE SYSTEM SHALL terminar la sesión y llevarlo a la pantalla de iniciar
   sesión.
3. R3.3 WHEN Juan cerró la sesión y vuelve atrás en el navegador
   THE SYSTEM SHALL llevarlo a la pantalla de iniciar sesión sin mostrar
   ningún dato de la app.

### R4. Proteger las pantallas

**Historia de usuario:** Como Juan, quiero que sin entrar no se vea nada de la
app, para que mis gastos no queden a la vista.

**Criterios de aceptación**

1. R4.1 WHEN alguien sin sesión abre cualquier pantalla protegida
   THE SYSTEM SHALL llevarlo a la pantalla de iniciar sesión sin mostrar el
   contenido de la pantalla pedida.
2. R4.2 WHEN Juan tiene la sesión iniciada y abre la pantalla de iniciar sesión
   o la de crear cuenta
   THE SYSTEM SHALL llevarlo a la pantalla de inicio.
3. R4.3 WHEN Juan tiene la sesión iniciada y recarga la página o cierra y
   vuelve a abrir el navegador
   THE SYSTEM SHALL mantener la sesión sin pedirle correo ni contraseña.
4. R4.4 WHEN la sesión venció o se borraron los datos de sesión del navegador
   THE SYSTEM SHALL tratarlo como "sin sesión" y llevarlo a la pantalla de
   iniciar sesión.

### R5. Fallos del servicio

**Historia de usuario:** Como Juan, quiero que la app me avise claro cuando no
puede conectarse, para saber que el problema no son mis datos.

**Criterios de aceptación**

1. R5.1 WHEN el servicio de autenticación no responde o falla de forma no
   prevista al crear una cuenta o iniciar sesión
   THE SYSTEM SHALL no iniciar la sesión y mostrar "No se pudo conectar.
   Inténtalo de nuevo.", sin culpar al correo ni a la contraseña.
2. R5.2 WHEN falla una creación de cuenta o un inicio de sesión (por cualquier
   motivo)
   THE SYSTEM SHALL conservar el correo escrito y vaciar el campo de
   contraseña.

## Requisitos no funcionales

- **NF1.** WHEN Juan crea una cuenta o inicia sesión
  THE SYSTEM SHALL mantener la contraseña oculta al escribirla y no incluirla
  nunca en la dirección (URL) de la página.
- **NF2.** WHEN se muestra cualquier pantalla o mensaje de login
  THE SYSTEM SHALL mostrarlo en español, sin texto en inglés.
- **NF3.** WHEN Juan usa el login
  THE SYSTEM SHALL guardar las cuentas y las sesiones solo en su equipo, sin
  enviarlas a servicios externos.

## Preguntas abiertas

- ¿Quieres que cada cuenta vea solo sus propios gastos? Hoy todas las cuentas
  comparten los mismos datos, así que el login cierra la puerta pero no separa
  la información. Si la respuesta es sí, es otra feature (y cambia cómo se
  guardan los gastos).
- ¿Te sirve que la app necesite Docker abierto para poder iniciar sesión, o
  prefieres revisarlo más adelante?
- ¿Alguna vez la usarás desde otro equipo o el celular? Eso cambiaría dónde
  corre el servicio de autenticación.
