# Plan de pruebas E2E: Login
Spec: docs/specs/2026-12-21-login · Fecha: 2026-12-21

## Precondiciones

- Supabase local arriba (`npx supabase start`, API en `http://127.0.0.1:54421`) con contraseña mínima de 8 y sin confirmación por correo.
- Chrome real vía Playwright (`playwright.config.ts`: servidor propio en el puerto 3100 y archivo de datos temporal por corrida; no toca `data/`).
- Datos de ejemplo inventados: correo único por corrida (`ana+<marca-de-tiempo>@example.com`) y contraseña `claveDeEjemplo1`.
- Cada caso parte de un contexto de navegador nuevo, sin cookies.

## Caso 1 - Happy path: crear cuenta, ver la sesión y cerrarla

- Cubre: R1.1, R3.1, R3.2, R3.3, NF1
- Pasos:
  1. Abrir `/registro`.
  2. Escribir el correo único y la contraseña `claveDeEjemplo1`, y pulsar "Crear cuenta".
  3. Comprobar la pantalla de inicio.
  4. Pulsar "Cerrar sesión".
  5. Volver atrás en el navegador.
- Resultado esperado:
  - Tras el paso 2 la URL es `/` y se ve "Hola, <correo en minúsculas>", el botón "Cerrar sesión" y el formulario "Registrar gasto".
  - Tras el paso 4 la URL es `/login`.
  - Tras el paso 5 la URL sigue siendo `/login`, no aparece "Hola," ni el formulario "Registrar gasto".
  - En ningún momento la contraseña aparece en la URL.

## Caso 2 - Fallido: credenciales incorrectas al iniciar sesión

- Cubre: R2.2, R5.2, NF2
- Pasos:
  1. Crear la cuenta de ejemplo (como en el caso 1) y cerrar sesión.
  2. En `/login`, escribir el correo de la cuenta con la contraseña `incorrecta99` y pulsar "Iniciar sesión".
  3. Escribir un correo que no tiene cuenta (`nadie+<marca>@example.com`) con `claveDeEjemplo1` y pulsar "Iniciar sesión".
- Resultado esperado:
  - En los pasos 2 y 3 se muestra exactamente "Correo o contraseña incorrectos." (el mismo texto en ambos casos).
  - La URL sigue siendo `/login`; no hay "Hola,".
  - El campo de correo conserva lo escrito y el campo de contraseña queda vacío.
  - El mensaje no contiene texto en inglés.

## Caso 3 - Fallido: abrir la app sin sesión

- Cubre: R4.1, R4.4, R4.2
- Pasos:
  1. Con un contexto nuevo, sin cookies, abrir `/`.
  2. Crear una cuenta (llega a `/`), borrar las cookies del contexto y recargar.
  3. Con la sesión iniciada de nuevo, abrir `/login`.
- Resultado esperado:
  - Paso 1: la URL termina en `/login` y no se ve "Hola," ni el formulario "Registrar gasto".
  - Paso 2: tras recargar, la URL es `/login` y no se ve ningún dato de la app.
  - Paso 3: abrir `/login` con sesión lleva a `/`.

## Huecos del spec

- **R5.1** ("No se pudo conectar. Inténtalo de nuevo.") no tiene caso E2E: el spec no define cómo simular que el servicio no responde sin apagar Supabase, y apagarlo afecta otros casos. Queda cubierto por pruebas unitarias.
- **R4.1** dice "cualquier pantalla protegida", pero hoy la app solo tiene `/`; el caso 3 solo puede comprobar esa ruta.
- Ninguno de los tres casos comprueba una cookie realmente vencida (R4.4 se prueba con las cookies borradas).
