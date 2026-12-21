# Tareas: Login

> Estado: Aprobado
> Fecha: 2026-12-21
> Requisitos: `docs/specs/2026-12-21-login/requirements.md`
> Diseño: `docs/specs/2026-12-21-login/design.md`

## Resumen

12 tareas en 4 fases: primero el servicio local (Supabase en Docker), luego las
reglas que no dependen de pantallas (validar, traducir errores, servicio de
autenticación, decidir ruta), después la guardia de rutas y, al final, las
pantallas, el retiro del login anterior y un recorrido completo en Chrome real.
Reglas antes que pantallas.

## Cómo leer este archivo

Estados: `[ ]` pendiente · `[~]` en curso · `[x]` hecha · `[!]` bloqueada.

Este archivo tiene dos partes: el plan (las tareas, arriba) y el registro de
construcción (al final). Durante la construcción, en el plan solo cambia el
estado de las tareas; si el plan cambia (una tarea nueva, partida o
descartada), se anota el motivo en el registro. Lo que pasa mientras se
construye (decisiones, desvíos del spec, resultado de las pruebas) va solo en
el registro, citando el número de tarea.

## Tareas

### Fase 1: Servicio de autenticación local

- [x] **T1. Configurar Supabase local para exigir contraseña de 8 caracteres y no pedir confirmación por correo**
  - **Cubre:** R1.3, NF3
  - **Diseño:** Servicio Supabase local (`supabase/config.jsonc`, `.env.local`)
  - **Depende de:** ninguna
  - **Hecha cuando:** con Docker abierto y `npx supabase start` corriendo, (a)
    una petición de registro al servicio con `ana@ejemplo.com` y la contraseña
    `corta12` (7 caracteres) es rechazada con error de contraseña débil
    (R1.3); (b) con `claveDeEjemplo1` crea la cuenta y devuelve sesión sin
    pedir confirmar el correo; (c) iniciar sesión con `Ana@ejemplo.com` entra a
    la misma cuenta; (d) `NEXT_PUBLIC_SUPABASE_URL` en `.env.local` apunta a
    `127.0.0.1` o `localhost` y `.env.local` sigue ignorado por git, y existe un
    `.env.local.example` con valores inventados (NF3).

### Fase 2: Reglas de autenticación

- [x] **T2. Crear `validarCredenciales` que devuelve el mensaje por campo**
  - **Cubre:** R1.3, R1.4, R2.3
  - **Diseño:** `validarCredenciales` (`src/core/auth/validar-credenciales.ts`)
  - **Depende de:** ninguna
  - **Hecha cuando:** pruebas de Vitest pasan con estos casos: modo registro
    con `ana@ejemplo.com` y `corta12` devuelve "La contraseña debe tener al
    menos 8 caracteres." en contraseña (R1.3); registro con correo vacío,
    contraseña vacía y `ana@` devuelve "Escribe tu correo.", "Escribe tu
    contraseña." y "Escribe un correo válido." respectivamente (R1.4); modo
    login con correo vacío o contraseña vacía devuelve el mensaje del campo
    vacío, y con `ana@` y `abc` no devuelve errores de formato ni de largo
    (R2.3); `claveDeEjemplo1` y `ana@ejemplo.com` no devuelven errores.

- [x] **T3. Crear `traducirError` que convierte errores del servicio en mensajes en español**
  - **Cubre:** R1.2, R2.2, R5.1, NF2
  - **Diseño:** `traducirError` (`src/core/auth/traducir-error.ts`)
  - **Depende de:** ninguna
  - **Hecha cuando:** pruebas de Vitest pasan: un error con código
    `user_already_exists` devuelve "Ese correo ya tiene una cuenta. Inicia
    sesión." (R1.2); `invalid_credentials` devuelve "Correo o contraseña
    incorrectos." (R2.2); un error de red, un `undefined`, un texto en inglés
    no reconocido y un error de límite de peticiones devuelven "No se pudo
    conectar. Inténtalo de nuevo." (R5.1); ningún mensaje devuelto contiene
    texto en inglés (NF2).

- [x] **T4. Crear `servicio-auth` con `crearCuenta`, `iniciarSesion` y `cerrarSesion` sobre un cliente simulado**
  - **Cubre:** R1.1, R1.2, R2.1, R2.2, R3.2
  - **Diseño:** `servicio-auth` (`src/core/auth/servicio-auth.ts`)
  - **Depende de:** T3
  - **Hecha cuando:** pruebas de Vitest con un cliente falso pasan: `crearCuenta`
    con `  Ana@Ejemplo.com ` y `claveDeEjemplo1` envía `ana@ejemplo.com` y
    devuelve `ok` (R1.1); si el cliente falso responde "correo ya existe", o
    devuelve un usuario sin identidades, devuelve el mensaje de correo en uso
    (R1.2); `iniciarSesion` con credenciales aceptadas devuelve `ok` (R2.1);
    con credenciales inválidas, tanto de correo inexistente como de clave
    mala, devuelve el mismo "Correo o contraseña incorrectos." (R2.2);
    `cerrarSesion` llama a `signOut` del cliente (R3.2); si el cliente lanza
    una excepción, ninguna función lanza y devuelve `ok: false`.

- [x] **T5. Crear `decidirRuta` que dice si una ruta pasa o a dónde redirige**
  - **Cubre:** R4.1, R4.2
  - **Diseño:** `decidirRuta` (`src/core/auth/decidir-ruta.ts`)
  - **Depende de:** ninguna
  - **Hecha cuando:** pruebas de Vitest pasan: sin sesión, `/`, `/gastos` y
    `/cualquier-cosa` devuelven redirigir a `/login` (R4.1); con sesión,
    `/login` y `/registro` devuelven redirigir a `/` (R4.2); sin sesión,
    `/login` y `/registro` pasan; con sesión, `/` pasa.

### Fase 3: Guardia de rutas

- [x] **T6. Crear los clientes Supabase y la guardia `proxy.ts` que protege todas las rutas**
  - **Cubre:** R3.3, R4.1, R4.2, R4.4
  - **Diseño:** Guardia (`src/proxy.ts`) y clientes Supabase (`src/lib/supabase/navegador.ts`, `servidor.ts`)
  - **Depende de:** T1, T5
  - **Hecha cuando:** pruebas de Vitest de la guardia con un "usuario" simulado
    pasan: sin usuario, pedir `/` responde redirección a `/login` sin
    contenido (R4.1); con usuario, pedir `/login` y `/registro` redirige a `/`
    (R4.2); si la consulta de usuario devuelve nada o error (sesión vencida o
    cookie inválida), se trata como sin sesión y redirige a `/login` (R4.4);
    toda respuesta, redirigida o no, lleva `Cache-Control: no-store` (R3.3). Con
    la app corriendo y Supabase encendido, `curl` a `/` sin cookies devuelve
    307 a `/login`.

### Fase 4: Pantallas, limpieza y recorrido completo

- [x] **T7. Crear `FormularioAuth` con errores junto a cada campo y contraseña oculta**
  - **Cubre:** R1.3, R1.4, R2.3, R5.2, NF1
  - **Diseño:** `FormularioAuth` (`src/components/FormularioAuth.tsx`)
  - **Depende de:** T2
  - **Hecha cuando:** pruebas de Testing Library pasan: en modo registro,
    `corta12` muestra "La contraseña debe tener al menos 8 caracteres." junto
    al campo contraseña y no llama a la acción de envío (R1.3); correo vacío,
    contraseña vacía y `ana@` muestran su mensaje junto al campo afectado
    (R1.4); en modo login, un campo vacío muestra "Escribe tu correo." o
    "Escribe tu contraseña." junto a ese campo (R2.3); si la acción de envío
    devuelve un fallo, el campo de correo conserva `ana@ejemplo.com` y el de
    contraseña queda vacío (R5.2); el campo de contraseña es `type="password"`,
    el formulario usa método `post` y no existe botón para mostrar la
    contraseña (NF1).

- [x] **T8. Crear la pantalla `/registro` conectada al servicio**
  - **Cubre:** R1.1, R1.2, R5.1
  - **Diseño:** Página `/registro`
  - **Depende de:** T4, T6, T7
  - **Hecha cuando:** pruebas de Testing Library con servicio simulado pasan:
    con `ana@ejemplo.com` y `claveDeEjemplo1` aceptados, se navega a `/`
    (R1.1); con respuesta de correo en uso se ve "Ese correo ya tiene una
    cuenta. Inicia sesión." y el correo sigue escrito (R1.2); con un servicio
    que falla por red se ve "No se pudo conectar. Inténtalo de nuevo." y no se
    navega (R5.1). La pantalla tiene el título "Crear cuenta", el botón "Crear
    cuenta" y el enlace "¿Ya tienes cuenta? Inicia sesión" (los E2E existentes
    dependen de estos textos).

- [x] **T9. Crear la pantalla `/login` conectada al servicio**
  - **Cubre:** R2.1, R2.2, R5.1
  - **Diseño:** Página `/login`
  - **Depende de:** T4, T6, T7
  - **Hecha cuando:** pruebas de Testing Library con servicio simulado pasan:
    credenciales aceptadas navegan a `/` (R2.1); credenciales inválidas (misma
    respuesta para correo inexistente y clave mala) muestran "Correo o
    contraseña incorrectos." (R2.2); un fallo de red muestra "No se pudo
    conectar. Inténtalo de nuevo." y no navega (R5.1). La pantalla tiene el
    título "Iniciar sesión", el botón "Iniciar sesión" y el enlace "¿No tienes
    cuenta? Regístrate".

- [x] **T10. Crear el inicio con "Hola, <correo>" y el botón "Cerrar sesión"**
  - **Cubre:** R3.1, R3.2
  - **Diseño:** `BarraSesion` (`src/components/BarraSesion.tsx`) y página `/`
  - **Depende de:** T4, T6
  - **Hecha cuando:** pruebas de Testing Library pasan: con el usuario simulado
    `ana@ejemplo.com`, la pantalla de inicio muestra "Hola, ana@ejemplo.com" y
    un botón "Cerrar sesión", junto con la app de gastos (R3.1); al pulsar el
    botón se llama a `cerrarSesion` y se navega a `/login` (R3.2).

- [x] **T11. Retirar el login anterior y su spec**
  - **Cubre:** R4.1
  - **Diseño:** Tabla "Qué se reemplaza"
  - **Depende de:** T8, T9, T10
  - **Hecha cuando:** los archivos de la tabla "Qué se reemplaza" que quedan
    sin uso (`src/lib/auth/*`, `src/lib/supabase/client.ts`,
    `src/lib/supabase-browser.ts`, `AuthForm.tsx`, `PantallaAuth.tsx`,
    `CerrarSesion.tsx` y las pruebas anteriores de `tests/auth/` que no
    pertenezcan a las piezas nuevas) ya no existen; una búsqueda de sus nombres
    en `src/` y `tests/` no da resultados; `npm run typecheck`, `npm test` y
    `npm run build` pasan; existe una sola guardia (`src/proxy.ts`) y
    `docs/specs/2026-12-17-autenticacion-supabase` se retira solo con el visto
    bueno de Juan.

- [x] **T12. Verificar el recorrido completo del login en Chrome real**
  - **Cubre:** R3.3, R4.3, R4.4, NF1, NF2, NF3
  - **Diseño:** Estrategia de pruebas (E2E con Playwright, `e2e/login.spec.ts`)
  - **Depende de:** T1, T11
  - **Hecha cuando:** con Supabase local encendido, `npm run test:e2e` pasa
    (incluidos `e2e/interfaz.spec.ts` y `e2e/registro-de-gastos.spec.ts`) y el
    nuevo `e2e/login.spec.ts`, con un correo único por corrida (`@example.com`),
    comprueba: crear cuenta, cerrar sesión y pulsar "atrás" termina en `/login`
    sin datos de la app (R3.3); recargar y abrir una pestaña nueva con las mismas
    cookies mantiene la sesión sin pedir credenciales (R4.3); borrar las cookies
    y recargar lleva a `/login` (R4.4); tras enviar, la URL no contiene la
    contraseña (NF1); ningún texto visible ni mensaje de error de login está en
    inglés (NF2); todas las peticiones de red de la prueba van a `localhost` o
    `127.0.0.1` (NF3).

## Decisiones pendientes que bloquean tareas

> Se heredan de "Decisiones pendientes" de `design.md`. Ninguna bloquea tareas
> hoy; son preguntas abiertas de los requisitos que Juan puede responder
> después.

- Ninguna bloquea. Si Juan responde que cada cuenta debe ver solo sus gastos o
  que usará otros equipos, es otra feature o cambia T1 y T6; no se hace aquí.

## Cobertura

| Requisito | Tareas |
|-----------|--------|
| R1 (R1.1 a R1.4) | T1, T2, T3, T4, T7, T8 |
| R2 (R2.1 a R2.3) | T2, T3, T4, T7, T9 |
| R3 (R3.1 a R3.3) | T4, T6, T10, T12 |
| R4 (R4.1 a R4.4) | T5, T6, T11, T12 |
| R5 (R5.1, R5.2) | T3, T7, T8, T9 |
| NF1 | T7, T12 |
| NF2 | T3, T12 |
| NF3 | T1, T12 |

## Registro de construcción

> Se llena al construir; al crear el spec queda vacío. Solo se agregan
> entradas, nunca se editan ni se borran. Lo más reciente va arriba.

### 2026-12-21 · T11 · Cierre

- **Hecho:** con el visto bueno de Juan se retiró con `git rm` `docs/specs/2026-12-17-autenticacion-supabase` (requisitos, diseño y tareas del login anterior). Sigue en el historial de git. Con esto T11 queda completa; el detalle del retiro del código está en la entrada anterior de T11.

### 2026-12-21 · T12 · Resultado de pruebas

- **Resultado:** `npx playwright test` en Chrome real contra Supabase local: 8 de 8 pasan (los 4 de `login.spec.ts` más `interfaz.spec.ts` y los 3 de `registro-de-gastos.spec.ts`). Cubre R3.3 (atrás tras cerrar sesión), R4.3 (recarga y pestaña nueva con las mismas cookies), R4.4 (sin cookies lleva a `/login`), NF1 (la contraseña no aparece en ninguna URL), NF2 (`lang="es"` y mensaje en español) y NF3 (solo peticiones a `localhost`/`127.0.0.1`).
- **Decisión:** el mensaje de error se busca con `.login-error` y no con `getByRole("alert")`, porque Next.js tiene su propio anunciador con `role="alert"`. Alternativa descartada: `.first()`, que dependería del orden.
- **Límite de NF3:** el E2E solo ve las peticiones del navegador; lo que hace el servidor de Next hacia Supabase (también local) no lo ve. El monitor de red (`npm run verificar:red`) cubre el lado del servidor para los gastos.

### 2026-12-21 · T11 · Retiro del login anterior (parcial)

- **Hecho:** retirados con `git rm` `src/lib/auth/*`, `src/lib/supabase/client.ts`, `src/lib/supabase-browser.ts`, `AuthForm.tsx`, `PantallaAuth.tsx`, `CerrarSesion.tsx` y las 5 pruebas viejas de `tests/auth/`. Una búsqueda de sus nombres en `src/`, `tests/`, `e2e/` y `scripts/` no da resultados. `npm run typecheck` limpio, `npm test` 110 pruebas pasan y `npm run build` compila. Hay una sola guardia, `src/proxy.ts`.
- **Pendiente (decisión de Juan):** retirar `docs/specs/2026-12-17-autenticacion-supabase`. La tarea lo exige solo con su visto bueno, por eso T11 queda `[~]`.

### 2026-12-21 · T10 · Decisión

- **Decisión:** `src/app/page.tsx` es un componente de servidor que lee el usuario con `crearClienteServidor` y pasa el correo a `BarraSesion`. Si no hay usuario, redirige a `/login` como segunda red de seguridad (la guardia ya lo impide).
- **Alternativa descartada:** leer el correo en el navegador; mostraría un destello sin correo al cargar.

### 2026-12-21 · T7 · Desvío de implementación

- **Qué pasó:** la primera versión de `FormularioAuth` ponía el mensaje de error dentro del `<label>`, y al aparecer el error el nombre del campo dejaba de ser solo "Correo electrónico" (la prueba de R1.4 lo detectó).
- **Decisión:** el error va fuera del label, enlazado con `aria-describedby` y `aria-invalid`. Así el nombre del campo no cambia y los lectores de pantalla leen el error. Los textos y etiquetas quedan iguales, por eso los E2E existentes siguen sirviendo.

### 2026-12-21 · T6 · Resultado de pruebas y convención verificada

- **Convención de Next (leída en `node_modules/next/dist/docs/app/api-reference/file-conventions/proxy.md`, Next 16.5.3):** `middleware` quedó obsoleto y se llama `proxy`; el archivo es `src/proxy.ts`, exporta `proxy` y un `config.matcher`.
- **Pruebas:** 5 de 5 pasan con la consulta de usuario simulada (sin usuario redirige, con usuario `/login` y `/registro` redirigen a `/`, error o excepción cuenta como sin sesión, toda respuesta lleva `Cache-Control: no-store`).
- **Con la app real (servidor de desarrollo en el puerto 3200, detenido después):** `curl` a `/` sin cookies devuelve `307` con `location: /login` y `cache-control: no-store`; `/login` devuelve `200`; `POST /api/rpc` sin cookies devuelve `307` a `/login`.

### 2026-12-21 · T2-T5 · Resultado de pruebas

- **Resultado:** 21 pruebas nuevas pasan (`validar-credenciales` 6, `traducir-error` 5, `servicio-auth` 7, `decidir-ruta` 3).
- **Decisión:** `servicio-auth` recorta y pasa a minúsculas el correo antes de enviarlo, para no depender solo de que Supabase lo normalice. Un error de límite de peticiones (`over_request_rate_limit`) se trata como `conexion`, como pide T3.

### 2026-12-21 · T1 · Decisión y resultado de pruebas

- **Hecho:** `supabase/config.jsonc` pasa `minimum_password_length` de 6 a 8 (la CLI instalada, 3.7.0, usa `config.jsonc` y no `config.toml`). Se reinició Supabase con `npx supabase stop` y `npx supabase start`; los datos locales se conservaron (el stop hace copia). Se creó `.env.local.example` con valores inventados.
- **Resultado:** `tests/auth/supabase-local.test.ts`, 4 de 4 ejecutadas y pasando, ninguna saltada: (a) `corta12` es rechazada con `weak_password`, (b) `claveDeEjemplo1` crea la cuenta y devuelve sesión sin confirmar, (c) entrar con `Ana+...` entra a la cuenta `ana+...`, (d) la URL es local, `.env.local` está ignorado y el ejemplo no contiene claves.
- **No hay `npm run db:start`:** este spec no lo pide; se usa `npx supabase start` como dice T1.
