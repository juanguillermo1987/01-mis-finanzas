# Tareas: Autenticación con correo y contraseña

> Estado: Aprobado
> Fecha: 2026-12-17
> Requisitos: `docs/specs/2026-12-17-autenticacion-supabase/requirements.md`
> Diseño: `docs/specs/2026-12-17-autenticacion-supabase/design.md`

## Resumen

15 tareas en 4 fases: base del proyecto y Supabase local (T1-T2), reglas puras
y clientes (T3-T6, T13), pantallas (T7-T10) y pruebas de extremo a extremo
(T11-T12, T14-T15). T1 es prerrequisito de todo lo demás; T2 lo es de las pruebas E2E. T13 (clientes
de Supabase) está en la Fase 2 y T8, T9 y T10 dependen de ella; T14 y T15 están
en la Fase 4. Las pruebas E2E (T11-T12 y T14-T15) y la prueba real de T2
necesitan Docker Desktop abierto y `npm run db:start` corriendo.

## Cómo leer este archivo

Estados: `[ ]` pendiente · `[~]` en curso · `[x]` hecha · `[!]` bloqueada.

Este archivo tiene dos partes: el plan (las tareas, arriba) y el registro de
construcción (al final). Durante la construcción, en el plan solo cambia el
estado de las tareas; si el plan cambia (una tarea nueva, partida o
descartada), se anota el motivo en el registro. Lo que pasa mientras se
construye (decisiones, desvíos del spec, resultado de las pruebas) va solo en
el registro, citando el número de tarea.

## Tareas

### Fase 1: Base del proyecto y Supabase local

- [ ] **T1. Crear el proyecto Next.js + TypeScript con Vitest y Playwright configurados**
  - **Cubre:** NF2
  - **Diseño:** Architecture > "Proyecto base y Supabase local"; Decisiones pendientes (convenciones de Next)
  - **Depende de:** ninguna
  - **Hecha cuando:** (1) tras instalar Next y antes de escribir el código del guardia o de las pantallas, se leyeron las guías en `node_modules/next/dist/docs/` y el Registro anota las convenciones vigentes (nombre del archivo del guardia, lectura de cookies); (2) `npm run build` y `npm run lint` pasan; (3) `npm test` corre Vitest (con jsdom y React Testing Library configurados) y una prueba sobre el layout raíz verifica `<html lang="es">` (NF2); (4) `npx playwright test --list` lista al menos una prueba de humo sin error de configuración; (5) existe `.gitignore` y `git check-ignore .env.local` lo confirma ignorado; (6) `package.json` conserva la dependencia `supabase` ya existente y añade `@supabase/supabase-js` y `@supabase/ssr`. Mecánica: no requiere Docker.

- [ ] **T2. Dejar Supabase local configurado y arrancable con registro abierto, sin confirmación y contraseña mínima 8**
  - **Cubre:** R1.1, R1.3
  - **Diseño:** Architecture > "Proyecto base y Supabase local"; Data Models (configuración `config.toml`); Interfaces > Scripts y entorno
  - **Depende de:** T1
  - **Hecha cuando:** (precondición: Docker Desktop abierto) (1) existe `supabase/config.toml` (creado con `npx supabase init`, usando la CLI ya instalada en el proyecto) con `enable_signup = true`, confirmaciones de correo desactivadas y longitud mínima de contraseña 8, con los nombres de clave verificados contra la versión instalada de la CLI y anotados en el Registro si difieren de `design.md`; (2) `npm run db:start` levanta el servicio y `npm run db:stop` lo detiene; (3) `.env.example` (en git) y `.env.local` (fuera de git) tienen `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`, el primero con la URL local y el segundo con la anon key que entrega `supabase status` (en `.env.example` valores de relleno); (4) con `db:start` corriendo, una prueba de integración de Vitest (en un archivo aparte que, si la URL local no responde, se salta con un aviso visible y no falla; para dar la tarea por hecha debe ejecutarse y pasar, no saltarse) llama a `signUp` real con `@supabase/supabase-js` (instalado por T1), un correo único inventado `ana+<marca>@ejemplo.com` y una contraseña de 8 caracteres, y obtiene una sesión sin confirmar correo (R1.1); (5) la misma prueba, con otro correo único inventado y una contraseña de 7 caracteres, recibe un error del servidor y ninguna sesión, y un `signInWithPassword` posterior con ese mismo correo y contraseña también falla, lo que muestra que no se creó el usuario (R1.3).

### Fase 2: Reglas, clientes y guardia de rutas

- [ ] **T3. Implementar la validación de correo y contraseña con mensajes por campo**
  - **Cubre:** R1.3, R1.4, R2.3
  - **Diseño:** Interfaces > `validateCredentials`; Error Handling (textos)
  - **Depende de:** T1
  - **Hecha cuando:** pruebas Vitest sobre `validateCredentials(email, password, modo)`: (1) en `registro`, con `ana@ejemplo.com` y una contraseña de 7 caracteres devuelve `{ password: "La contraseña debe tener al menos 8 caracteres." }` (R1.3); (2) en `registro`, con correo vacío devuelve `email: "Escribe tu correo."`, con contraseña vacía devuelve `password: "Escribe tu contraseña."` y con `ana@` devuelve `email: "Escribe un correo válido."`, cada error solo en el campo afectado (R1.4); (3) en `login`, con correo vacío o contraseña vacía devuelve el mismo error "Escribe tu correo." / "Escribe tu contraseña." solo en el campo vacío (R2.3); (4) en `login`, una contraseña de 7 caracteres y un correo `ana@` no devuelven error de longitud ni de formato (esas dos reglas son solo de registro); (5) con `ana@ejemplo.com` (también con espacios alrededor) y `clave-ejemplo-123` devuelve objeto vacío en ambos modos, y los mensajes de (1) a (3) son exactamente los textos de Error Handling de `design.md`, en español.

- [ ] **T4. Implementar el mapa de errores de Supabase a mensajes en español**
  - **Cubre:** R1.2, R1.3, R2.2, R5.1, NF2
  - **Diseño:** Interfaces > `mapAuthError`; Error Handling
  - **Depende de:** T1
  - **Hecha cuando:** pruebas Vitest sobre `mapAuthError` con errores inventados de Supabase: (1) el error de usuario ya registrado devuelve `tipo: "correo_en_uso"` y el mensaje "Ese correo ya tiene una cuenta. Inicia sesión." (R1.2); (2) el error de credenciales inválidas devuelve `tipo: "credenciales"` y "Correo o contraseña incorrectos.", y el resultado es idéntico (mismo objeto) para el error de correo inexistente y el de contraseña errónea (R2.2); (3) el error de contraseña débil/corta rechazado por el servidor devuelve `tipo: "contrasena_corta"` y "La contraseña debe tener al menos 8 caracteres." (R1.3); (4) un fallo de red y un error desconocido devuelven `tipo: "conexion"` y "No se pudo conectar. Inténtalo de nuevo.", sin mencionar correo ni contraseña (R5.1); (5) para cada uno de los casos anteriores el mensaje devuelto no contiene el texto original en inglés del error de entrada (por ejemplo "Invalid login credentials") y es exactamente la cadena en español indicada (NF2).

- [ ] **T5. Implementar la decisión de redirección según sesión y ruta**
  - **Cubre:** R3.2, R4.1, R4.2
  - **Diseño:** Interfaces > `decideRedirect`
  - **Depende de:** T1
  - **Hecha cuando:** pruebas Vitest: (1) sin sesión en `/` devuelve `/login` y en una ruta nueva inventada (`/gastos`) también (R4.1, R3.2); (2) con sesión en `/login` y en `/registro` devuelve `/` (R4.2); (3) sin sesión en `/login` y `/registro`, y con sesión en `/`, devuelve `null`.

- [ ] **T6. Crear el guardia de rutas que refresca la sesión y redirige**
  - **Cubre:** R3.2, R4.1, R4.2, R4.3, R4.4
  - **Diseño:** Architecture > Guardia de rutas; Data Flow escenarios 2-5
  - **Depende de:** T1, T5
  - **Hecha cuando:** pruebas Vitest con el cliente de Supabase simulado y el nombre/convención del guardia anotados en T1: (1) sin sesión una petición a `/` responde con redirección a `/login` (R4.1); (2) con sesión una petición a `/login` redirige a `/` (R4.2); (3) con sesión válida el guardia refresca y reescribe las cookies de sesión y deja pasar (R4.3); (4) si el refresco falla por token vencido, redirige a `/login` (R4.4); (5) las respuestas de rutas protegidas llevan `Cache-Control: no-store` (R3.2). La verificación con cookies reales queda en T12. Mecánica: no requiere Docker.

- [ ] **T13. Crear los clientes de Supabase de navegador y de servidor**
  - **Cubre:** R4.3
  - **Diseño:** Architecture > tabla (`lib/supabase/client.ts` / `server.ts`)
  - **Depende de:** T1
  - **Hecha cuando:** pruebas Vitest con `@supabase/ssr` simulado: (1) el cliente de navegador se crea con `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` tomadas del entorno de prueba (con valores inventados); (2) el cliente de servidor se crea con esa misma URL y clave y con un adaptador de cookies que lee y escribe sobre el almacén de cookies, según la convención anotada en T1 (R4.3). La persistencia real de la sesión queda en T12. Mecánica: no requiere Docker.

### Fase 3: Pantallas

- [ ] **T7. Construir el componente AuthForm con errores por campo y contraseña oculta**
  - **Cubre:** R1.4, R2.3, R5.2, NF1, NF2
  - **Diseño:** Architecture > `AuthForm`; Decisiones de diseño (POST, contraseña fuera de la URL)
  - **Depende de:** T3, T4
  - **Hecha cuando:** pruebas Vitest con React Testing Library: (1) en modo registro, enviar con campos vacíos o con correo `ana@` muestra el error exacto de `validateCredentials` ("Escribe tu correo." / "Escribe tu contraseña." / "Escribe un correo válido.") junto a cada campo afectado, y en modo login enviar con campos vacíos muestra "Escribe tu correo." / "Escribe tu contraseña." junto a cada campo vacío; en ambos casos no se llama a la acción de envío (R1.4, R2.3); (2) con una acción de envío simulada que devuelve el error de conexión ya traducido por `mapAuthError`, tras enviar `ana@ejemplo.com` y una contraseña se muestra "No se pudo conectar. Inténtalo de nuevo.", el campo de correo conserva `ana@ejemplo.com` y el de contraseña queda vacío (R5.2); (3) el campo de contraseña tiene `type="password"`, el formulario tiene `method="post"` (no `get`) y el envío con JavaScript no recarga la página (el evento `submit` queda con `defaultPrevented`) (NF1); (4) las etiquetas "Correo electrónico" y "Contraseña" aparecen en ambos modos, el botón dice "Crear cuenta" en registro e "Iniciar sesión" en login, y ningún texto visible del componente está en inglés (NF2).

- [ ] **T8. Construir la pantalla /registro conectada a Supabase**
  - **Cubre:** R1.1, R1.2, R1.3, R5.1
  - **Diseño:** Interfaces > Pantallas `/registro`; Data Flow escenario 1
  - **Depende de:** T13, T7
  - **Hecha cuando:** pruebas Vitest con Supabase simulado: (1) con `ana@ejemplo.com` y contraseña de 8 caracteres llama a `signUp`, navega a `/` y refresca la ruta (R1.1); (2) si Supabase responde "ya registrado" se muestra "Ese correo ya tiene una cuenta. Inicia sesión.", no se navega y el correo escrito se conserva (R1.2); (3) con contraseña de 7 caracteres no se llama a `signUp` y se muestra "La contraseña debe tener al menos 8 caracteres." (R1.3); (4) si `signUp` falla por red se muestra "No se pudo conectar. Inténtalo de nuevo." y no se navega (R5.1); (5) la pantalla muestra los campos "Correo electrónico" y "Contraseña", el botón "Crear cuenta" y el enlace "¿Ya tienes cuenta? Inicia sesión" que apunta a `/login`.

- [ ] **T9. Construir la pantalla /login conectada a Supabase**
  - **Cubre:** R2.1, R2.2, R5.1
  - **Diseño:** Interfaces > Pantallas `/login`; Data Flow escenarios 1 (mismo flujo con `signInWithPassword`)
  - **Depende de:** T13, T7
  - **Hecha cuando:** pruebas Vitest con Supabase simulado: (1) con credenciales válidas de `ana@ejemplo.com` llama a `signInWithPassword`, navega a `/` y refresca la ruta (R2.1); (2) con error de credenciales muestra "Correo o contraseña incorrectos." y no navega (R2.2); (3) si `signInWithPassword` falla por red muestra "No se pudo conectar. Inténtalo de nuevo." y no navega (R5.1); (4) la pantalla usa el modo `login`: con `ana@ejemplo.com` y una contraseña de 7 caracteres sí llama a `signInWithPassword` (no se bloquea por longitud mínima) (R2.1); (5) la pantalla muestra los campos "Correo electrónico" y "Contraseña", el botón "Iniciar sesión" y el enlace "¿No tienes cuenta? Regístrate" que apunta a `/registro`.

- [ ] **T10. Construir la pantalla de inicio con el correo y el botón Cerrar sesión**
  - **Cubre:** R3.1, R1.1, R2.1, NF2
  - **Diseño:** Interfaces > Pantalla `/`; Architecture > Pantalla de inicio `/` + `CerrarSesion`; Data Flow escenario 5
  - **Depende de:** T13
  - **Hecha cuando:** pruebas Vitest con React Testing Library y los clientes de Supabase simulados (cliente de servidor para leer el usuario, cliente de navegador para `signOut`): (1) con un usuario simulado `ana@ejemplo.com` la pantalla muestra "Hola, ana@ejemplo.com" y el botón "Cerrar sesión" (destino de R1.1 y R2.1; la verificación real queda en T11); (2) al pulsar el botón se llama a `signOut` una vez y se navega a `/login` (R3.1); (3) todos los textos visibles de la pantalla están en español, sin texto en inglés (NF2).

### Fase 4: Pruebas de extremo a extremo

- [ ] **T11. Probar el registro y el cierre de sesión contra Supabase local**
  - **Cubre:** R1.1, R1.2, R3.1, R3.2
  - **Diseño:** Unit Testing Strategy (E2E); Data Flow escenarios 1 y 5
  - **Depende de:** T8, T10, T6, T13, T2
  - **Hecha cuando:** (precondición: Docker Desktop abierto y `npm run db:start` corriendo) Playwright, con un correo único inventado `ana+<marca>@ejemplo.com`: (1) registrarse con una contraseña de 8 o más caracteres lleva a `/` y muestra "Hola, <correo>" (R1.1); (2) en un contexto de navegador nuevo, sin sesión, registrar el mismo correo escrito con otras mayúsculas (`Ana+<marca>@ejemplo.com`) muestra "Ese correo ya tiene una cuenta. Inicia sesión.", la URL sigue en `/registro` y no aparece "Hola," (R1.2); (3) con la sesión del paso (1), pulsar "Cerrar sesión" termina en `/login` (R3.1); (4) tras cerrar sesión, ir atrás y abrir `/` termina en `/login` sin mostrar "Hola," (R3.2).

- [ ] **T12. Probar la protección de pantallas, la persistencia y el vencimiento de sesión contra Supabase local**
  - **Cubre:** R4.1, R4.2, R4.3, R4.4
  - **Diseño:** Unit Testing Strategy (E2E); Architecture > Guardia de rutas; Data Flow escenarios 2-4
  - **Depende de:** T11
  - **Hecha cuando:** (precondición: Docker Desktop abierto y `npm run db:start` corriendo) Playwright, con correo inventado único `ana+<marca>@ejemplo.com`: (1) sin sesión abrir `/` redirige a `/login` sin mostrar "Hola," (R4.1); (2) con sesión abrir `/login` y `/registro` termina en `/` (R4.2); (3) recargar la página, y abrir un contexto nuevo con las cookies guardadas e ir a `/`, mantiene la sesión: se ve "Hola, <correo>" sin pasar por `/login` (R4.3); (4) borrar las cookies de sesión y navegar a `/` redirige a `/login` (R4.4).

- [ ] **T14. Probar el inicio de sesión contra Supabase local**
  - **Cubre:** R2.1, R2.2
  - **Diseño:** Unit Testing Strategy (E2E); Interfaces > Pantalla `/login`
  - **Depende de:** T8, T9, T10, T2
  - **Hecha cuando:** (precondición: Docker Desktop abierto y `npm run db:start` corriendo) Playwright; en la preparación de la prueba se crea con `/registro` una cuenta inventada `ana+<marca>@ejemplo.com` y se cierra sesión con el botón. (1) iniciar sesión con las credenciales correctas llega a `/` y muestra "Hola, <correo>" (R2.1); (2) con contraseña errónea se muestra "Correo o contraseña incorrectos." y la URL sigue en `/login` (R2.2); (3) con un correo inexistente se muestra exactamente el mismo mensaje y la URL sigue en `/login` (R2.2).

- [ ] **T15. Probar contraseña oculta fuera de la URL e idioma español de las pantallas contra Supabase local**
  - **Cubre:** NF1, NF2
  - **Diseño:** Unit Testing Strategy (E2E); Decisiones de diseño (POST, contraseña fuera de la URL); Error Handling (NF2)
  - **Depende de:** T11, T9
  - **Hecha cuando:** (precondición: Docker Desktop abierto y `npm run db:start` corriendo) Playwright, con correo inventado único `ana+<marca>@ejemplo.com` y contraseña `clave-ejemplo-123`; la prueba registra la cuenta desde `/registro` (primer envío), cierra sesión con el botón y luego inicia sesión desde `/login` (segundo envío). (1) en `/login` y en `/registro` el campo de contraseña tiene `type="password"`, y la prueba registra todas las URLs navegadas (evento `framenavigated` de la página) y las URLs de las peticiones de documento durante ambos envíos: ninguna contiene `clave-ejemplo-123` (NF1); (2) `<html>` tiene `lang="es"` en `/login`, `/registro` e inicio (NF2); (3) los textos visibles son exactamente los de design.md: en `/registro` "Correo electrónico", "Contraseña", "Crear cuenta" y "¿Ya tienes cuenta? Inicia sesión"; en `/login` "Correo electrónico", "Contraseña", "Iniciar sesión" y "¿No tienes cuenta? Regístrate"; en inicio "Hola, <correo>" y "Cerrar sesión" (NF2); (4) en `/login`, un correo inexistente inventado con `clave-ejemplo-123` muestra el mensaje "Correo o contraseña incorrectos." (NF2; el comportamiento de R2.2 ya lo prueba T14).

## Decisiones pendientes que bloquean tareas

> Se heredan de "Decisiones pendientes" de `design.md`. Una tarea que dependa
> de una de ellas queda `[!]` hasta que Juan la resuelva.

- Ninguna bloquea tareas. La verificación de convenciones de Next.js se resuelve dentro de T1 (criterio 1) antes de T6 y T13.

## Cobertura

| Requisito | Tareas |
|-----------|--------|
| R1 (R1.1 a R1.4) | T2, T3, T4, T7, T8, T10, T11 |
| R2 (R2.1 a R2.3) | T3, T4, T9, T10, T14 |
| R3 (R3.1, R3.2) | T5, T6, T10, T11 |
| R4 (R4.1 a R4.4) | T5, T6, T12, T13 |
| R5 (R5.1, R5.2) | T4, T7, T8, T9 |
| NF1 | T7, T15 |
| NF2 | T1, T4, T7, T10, T15 |

## Registro de construcción

> Se llena al construir; al crear el spec queda vacío. Solo se agregan
> entradas, nunca se editan ni se borran. Lo más reciente va arriba.

### 2026-12-18 · Plan · Cambio de tareas

- **Qué cambió:** T2: el criterio 4 exige que la prueba de integración se ejecute y pase con `db:start` activo (no basta con que se salte); el criterio 5 hace observable "sin usuario creado" con un `signInWithPassword` posterior que debe fallar; `supabase init` se corre con la CLI local (`npx supabase`). T7: el criterio 2 exige mostrar el mensaje de conexión; el criterio 4 lista los textos exactos verificados; el criterio 3 añade que el envío no recarga la página. T9: refresco de la ruta tras navegar a `/` y criterio 5 con textos y enlace a `/registro`. T11: el criterio 2 corre en un contexto sin sesión y se reemplaza "no crea una segunda cuenta" por lo observable en la interfaz. T15: el criterio 1 usa el registro de URLs navegadas y peticiones de documento en vez del historial; se explicita la preparación de la cuenta; el criterio 3 completa las etiquetas de `/login`; el criterio 4 aclara que verifica el idioma.
- **Por qué:** hacer observables los criterios (R1.1, R1.3, R1.2, R5.2, NF1, NF2) y evitar pasos imposibles, como abrir `/registro` con sesión activa (R4.2) o leer el historial del navegador en Playwright.

### 2026-12-18 · Plan · Cambio de tareas

- **Qué cambió:** ronda 2 (cierre): T11 y T14 suman T2 como dependencia; T15 suma T9; el Resumen aclara que T2 es prerrequisito solo de las pruebas E2E.
- **Por qué:** las pruebas E2E necesitan `config.toml`, `.env.local` y `db:start` de T2, y T15 prueba la pantalla `/login` (T9).

### 2026-12-18 · Plan · Cambio de tareas

- **Qué cambió:** reordenado de dependencias: T8, T9 y T10 dependen de T13 en vez de T6; T11 suma T6 y T13; T6 ya no depende de T2.
- **Por qué:** con los clientes separados en T13, las pantallas no necesitan el guardia para construirse, y el guardia solo usa reglas puras (T5); T11 sí necesita guardia y clientes reales. T2 (Docker) no es necesaria para las pruebas simuladas de T6.

### 2026-12-18 · Plan · Cambio de tareas

- **Qué cambió:** T12 partida: NF1 y NF2 pasan a la nueva T15; T12 queda solo con R4.
- **Por qué:** T12 mezclaba protección de rutas con contraseña oculta e idioma; separarlas deja cada tarea E2E con un solo propósito.

### 2026-12-18 · Plan · Cambio de tareas

- **Qué cambió:** T11 partida: el inicio de sesión E2E (R2.1, R2.2) pasa a la nueva T14; T11 queda con registro y cierre de sesión.
- **Por qué:** T11 cubría seis comportamientos en una sola tarea; el login tiene su propia preparación (cuenta creada y sesión cerrada).

### 2026-12-18 · Plan · Cambio de tareas

- **Qué cambió:** T6 partida: los clientes de Supabase de navegador y servidor pasan a la nueva T13 (Fase 2); T6 queda solo con el guardia.
- **Por qué:** las pantallas (T8-T10) necesitan los clientes pero no el guardia, y T6 era demasiado grande.

### 2026-12-18 · Plan · Cambio de tareas

- **Qué cambió:** T4 añade el criterio `contrasena_corta` (R1.3) para el rechazo del servidor por contraseña corta.
- **Por qué:** el servidor puede rechazar la contraseña aunque la validación local falle en detectarlo; faltaba su mensaje en español.

### 2026-12-18 · Plan · Cambio de tareas

- **Qué cambió:** T1 añade dependencias `@supabase/supabase-js` y `@supabase/ssr`, jsdom, React Testing Library, prueba de humo de Playwright y `.gitignore` verificado.
- **Por qué:** las tareas posteriores (T2, T7, T13) las requieren y no estaba explícito dónde se instalaban.
