# Diseño: Autenticación con correo y contraseña

> Estado: Aprobado
> Fecha: 2026-12-17
> Requisitos: `docs/specs/2026-12-17-autenticacion-supabase/requirements.md`

## Resumen

Una app Next.js (TypeScript) que delega la autenticación en Supabase Auth
corriendo en local (con Docker). Hay tres pantallas en español: `/login`,
`/registro` e inicio (`/`). Un "guardia de rutas" (código que corre antes de
cada pantalla) lee la sesión desde las cookies, la refresca y redirige según
si hay sesión o no. La lógica pura (validación, mensajes de error en español,
decisión de redirección) vive en módulos pequeños que se prueban con Vitest;
el flujo completo se prueba con Playwright contra el Supabase local. Cubre
R1 a R5, NF1 y NF2.

## Decisiones pendientes

> Decisiones técnicas ya aprobadas por Juan (2026-12-17) y reflejadas abajo:
> Next.js + TypeScript, Supabase local, Supabase Auth con correo y contraseña,
> `@supabase/supabase-js` + `@supabase/ssr`, sin Prisma.

- **Convenciones vigentes de la versión de Next.js que se instale.** Aún no
  existe el scaffold, así que no se pueden leer las guías en
  `node_modules/next/dist/docs/`. No bloquea el plan: la tarea T1 debe leerlas
  y anotar en el Registro de construcción (por ejemplo, si el archivo del
  guardia sigue llamándose `middleware` o cambió de nombre, y cómo se leen las
  cookies en componentes de servidor) antes de que T6 escriba el guardia. No
  se asume nada de lo que se recuerde de versiones anteriores.

## Architecture

```mermaid
flowchart LR
    N[Navegador] --> G[Guardia de rutas]
    G -->|sesión válida| P[Pantallas: inicio]
    G -->|sin sesión| L[/login y /registro/]
    L --> F[AuthForm]
    F --> V[Validación]
    F --> E[Mapa de errores]
    F --> C[Cliente Supabase navegador]
    G --> S[Cliente Supabase servidor]
    C --> A[(Supabase Auth local)]
    S --> A
```

| Componente | Responsabilidad | Requisitos |
|------------|-----------------|------------|
| Proyecto base y Supabase local | Scaffold Next.js, scripts `db:start`/`db:stop`, `supabase/config.toml` (registro abierto, sin confirmación de correo, contraseña mínima 8), `.env.local`/`.env.example` | R1.1, R1.3 (regla en servidor) |
| `lib/auth/validation.ts` | Valida correo y contraseña antes de llamar al servicio | R1.3, R1.4, R2.3 |
| `lib/auth/errors.ts` | Traduce errores de Supabase a mensajes en español | R1.2, R2.2, R5.1, NF2 |
| `lib/auth/redirects.ts` | Decide a dónde va una ruta según haya sesión o no | R4.1, R4.2, R3.2 |
| `lib/supabase/client.ts` / `server.ts` | Crean los clientes de navegador y de servidor (`@supabase/ssr`) | R4.3 |
| Guardia de rutas (`middleware`, nombre a verificar en T1) | Refresca la sesión desde cookies y aplica `redirects.ts` | R3.2, R4.1, R4.2, R4.3, R4.4 |
| `AuthForm` (componente) | Campos, errores por campo, contraseña oculta, conserva correo y borra contraseña ante fallo | R1.4, R2.3, R5.2, NF1, NF2 |
| Pantalla `/registro` | Usa `AuthForm` + `signUp` | R1.1, R1.2, R1.3, R5.1 |
| Pantalla `/login` | Usa `AuthForm` + `signInWithPassword` | R2.1, R2.2, R5.1 |
| Pantalla de inicio `/` + `CerrarSesion` | Muestra el correo y cierra sesión | R3.1, R1.1, R2.1 |

**Decisiones de diseño**

- **Guardia en el borde, no por pantalla:** un solo punto que protege todo
  lo que no sea `/login` o `/registro`, así una pantalla nueva nace protegida
  (R4.1). Alternativa descartada: comprobar la sesión dentro de cada página;
  es fácil olvidarlo.
- **Decisión de redirección como función pura:** `decideRedirect(ruta,
  haySesion)` se prueba con Vitest sin levantar nada (R4.1, R4.2). Alternativa
  descartada: dejar la lógica dentro del guardia, solo probable con E2E.
- **Registro e inicio de sesión desde el cliente del navegador** (`signUp` /
  `signInWithPassword`) y luego refrescar la ruta: es lo más simple y deja
  las cookies de sesión puestas por `@supabase/ssr`. Alternativa descartada:
  acciones de servidor; más piezas sin beneficio para esta feature.
- **El formulario envía por POST y la contraseña nunca va a la URL (NF1):**
  los campos usan `type="password"` y el envío se maneja sin recargar; el
  `method="post"` queda como red de seguridad si el JavaScript no cargó.
  Alternativa descartada: GET (pondría la contraseña en la dirección).
- **Contraseña mínima 8 en dos sitios:** en el cliente (mensaje inmediato,
  R1.3) y en `config.toml` (regla real del servidor). Alternativa descartada:
  solo cliente; se saltaría llamando a la API directo.
- **Correo sin distinguir mayúsculas (supuesto de los requisitos):** Supabase
  Auth guarda el correo en minúsculas; el diseño lo aprovecha y lo verifica
  con una prueba, sin código propio. Además `validation.ts` recorta espacios.
- **Mensaje único para credenciales inválidas:** Supabase devuelve el mismo
  error para correo inexistente y contraseña errónea; `errors.ts` lo mapea a
  un solo texto (R2.2).
- **Vencimiento de sesión (R4.4):** el guardia refresca la sesión en cada
  petición; si el refresco falla (token vencido o cookie borrada), se trata
  como "sin sesión" y redirige a `/login`. La duración se deja en el valor por
  defecto de Supabase local (no la fijan los requisitos).

## Data Flow

```mermaid
sequenceDiagram
    actor U as Persona
    participant F as AuthForm
    participant V as validation
    participant C as Cliente Supabase
    participant A as Supabase Auth
    participant G as Guardia
    U->>F: Envía correo y contraseña
    F->>V: Valida
    V-->>F: Errores por campo (si hay)
    F->>C: signUp / signInWithPassword
    C->>A: Petición
    A-->>C: Sesión o error
    C-->>F: Resultado
    F->>F: Error: mapa a español, conserva correo, borra contraseña
    F->>G: Éxito: navega a "/" (cookies de sesión puestas)
    G->>A: Verifica/refresca sesión
    G-->>U: Muestra inicio
```

Escenarios:

1. **Crear cuenta:** valida, `signUp`, Supabase (sin confirmación) devuelve
   sesión, se navega a `/` (R1.1).
2. **Entrar a ruta protegida sin sesión:** el guardia no encuentra sesión
   válida y redirige a `/login` sin renderizar la pantalla (R4.1, R3.2, R4.4).
3. **Con sesión abre `/login` o `/registro`:** el guardia redirige a `/` (R4.2).
4. **Recarga o reabrir navegador:** las cookies de sesión persisten y el
   guardia las refresca (R4.3).
5. **Cerrar sesión:** `signOut`, se borran las cookies, se navega a `/login`;
   volver atrás pasa por el guardia y vuelve a `/login` (R3.1, R3.2). Las
   respuestas protegidas no deben guardarse en la caché del navegador
   (cabecera `Cache-Control: no-store` desde el guardia en rutas protegidas).

## Interfaces

### Pantallas

- `/registro`: campos "Correo electrónico" y "Contraseña", botón "Crear
  cuenta", enlace "¿Ya tienes cuenta? Inicia sesión". (R1)
- `/login`: campos "Correo electrónico" y "Contraseña", botón "Iniciar sesión",
  enlace "¿No tienes cuenta? Regístrate". (R2)
- `/` (inicio): texto "Hola, ana@ejemplo.com" y botón "Cerrar sesión". (R3.1)

### `validateCredentials(email, password, modo)`

- **Entrada:** `email: string`, `password: string`, `modo: "registro" | "login"`.
- **Salida:** `{ email?: string; password?: string }` con el mensaje de cada
  campo inválido; objeto vacío si todo está bien.
- **Reglas:** correo vacío o sin formato (solo en registro) y contraseña vacía
  fallan; la longitud mínima 8 solo se exige en `registro`.
- **Errores:** no lanza.
- **Requisitos:** R1.3, R1.4, R2.3

### `mapAuthError(error)`

- **Entrada:** error de Supabase (código/mensaje/estado) o fallo de red.
- **Salida:** `{ tipo: "correo_en_uso" | "credenciales" | "contrasena_corta" | "conexion"; mensaje: string }`.
  Un error desconocido se trata como `conexion` (R5.1), nunca culpando a los datos.
- **Requisitos:** R1.2, R2.2, R5.1, NF2

### `decideRedirect(ruta, haySesion)`

- **Entrada:** `ruta: string`, `haySesion: boolean`.
- **Salida:** `null` (dejar pasar) o la ruta destino (`"/login"` o `"/"`).
- **Reglas:** sin sesión y ruta protegida -> `/login`; con sesión y ruta
  `/login` o `/registro` -> `/`; resto -> `null`.
- **Requisitos:** R4.1, R4.2, R3.2

### Scripts y entorno

- `npm run db:start` / `db:stop` (envuelven `supabase start` / `stop`;
  requieren Docker Desktop abierto).
- `.env.local` (fuera de git): `NEXT_PUBLIC_SUPABASE_URL` y
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` locales. `.env.example` (en git): mismos
  nombres con valores de relleno.

## Data Models

No hay tablas propias: la identidad vive en el esquema `auth` que administra
Supabase (tabla de usuarios y sesiones). Esta feature no crea tablas ni
migraciones.

| Entidad | Campo | Tipo | Reglas |
|---------|-------|------|--------|
| Usuario (Supabase `auth.users`) | email | texto | Obligatorio, único, guardado en minúsculas |
| Usuario | contraseña | texto (cifrada por Supabase) | Mínimo 8 caracteres (`config.toml`) |
| Sesión (cookies) | access/refresh token | texto | Gestionadas por `@supabase/ssr`; nunca en la URL |

Ejemplo (datos inventados): `{ "email": "ana@ejemplo.com", "contraseña": "clave-ejemplo-123" }`

Configuración en `supabase/config.toml`: `enable_signup = true`,
`[auth.email] enable_confirmations = false`, `minimum_password_length = 8`
(los nombres exactos se verifican contra la versión instalada de la CLI).

## Error Handling

| Situación | Comportamiento | Mensaje al usuario | Requisito |
|-----------|----------------|--------------------|-----------|
| Registro con correo ya registrado | No crea cuenta; conserva el correo | "Ese correo ya tiene una cuenta. Inicia sesión." | R1.2 |
| Contraseña de menos de 8 (registro) | No llama al servicio | "La contraseña debe tener al menos 8 caracteres." | R1.3 |
| Correo o contraseña vacíos / correo sin formato (registro) | No llama al servicio; error junto al campo | "Escribe tu correo." / "Escribe tu contraseña." / "Escribe un correo válido." | R1.4 |
| Login con correo o contraseña vacíos | No llama al servicio; error junto al campo | "Escribe tu correo." / "Escribe tu contraseña." | R2.3 |
| Login con credenciales incorrectas | No inicia sesión; mismo texto para ambos casos | "Correo o contraseña incorrectos." | R2.2 |
| Servicio de autenticación caído o error desconocido | Conserva correo, borra contraseña | "No se pudo conectar. Inténtalo de nuevo." | R5.1, R5.2 |
| Ruta protegida sin sesión / sesión vencida | Redirige, no renderiza el contenido | (sin mensaje) | R4.1, R4.4 |
| Con sesión abre `/login` o `/registro` | Redirige a `/` | (sin mensaje) | R4.2 |
| Contraseña mostrada o en la URL | No debe ocurrir | n/a | NF1 |
| Cualquier texto en inglés | No debe ocurrir; `<html lang="es">` | n/a | NF2 |

## Unit Testing Strategy

- **Qué se prueba:** Vitest para `validation`, `errors`, `redirects`, el
  guardia (con el cliente de Supabase simulado) y los componentes de
  formulario/pantallas (React Testing Library con Supabase simulado).
  Playwright para el flujo real contra el Supabase local.
- **Casos por requisito:** cada criterio EARS tiene al menos una prueba (tabla
  abajo y "Hecha cuando" de cada tarea).
- **Precondición de E2E:** Docker Desktop abierto y `npm run db:start`
  corriendo. Cada prueba usa un correo único inventado (por ejemplo
  `ana+<marca-de-tiempo>@ejemplo.com`) para no chocar con corridas anteriores.
- **Datos de prueba:** siempre inventados.

| Requisito | Caso de prueba | Resultado esperado |
|-----------|----------------|--------------------|
| R1.1 | Vitest (pantalla, Supabase simulado): datos válidos; E2E: registrarse | Llama `signUp` y navega a `/`; en E2E se ve "Hola, <correo>" |
| R1.2 | Vitest: error "ya registrado" -> mensaje; E2E: registrar dos veces (segunda con mayúsculas distintas) | Mensaje de correo en uso; no hay segunda cuenta |
| R1.3 | Vitest: `validateCredentials` con 7 caracteres; `signUp` real con 7 caracteres contra Supabase local | Error de mínimo 8; el servidor también rechaza |
| R1.4 | Vitest: correo vacío, contraseña vacía, "ana@" | Error por campo, no llama al servicio |
| R2.1 | Vitest (pantalla) y E2E: login con cuenta creada | Navega a `/` |
| R2.2 | Vitest: error de credenciales; E2E: contraseña errónea y correo inexistente | Mismo mensaje en ambos, sin sesión |
| R2.3 | Vitest: login con campos vacíos | Error junto al campo, no llama al servicio |
| R3.1 | E2E: pulsar "Cerrar sesión" | Termina en `/login` |
| R3.2 | Vitest: `decideRedirect`; E2E: tras cerrar sesión, "atrás" y abrir `/` | Termina en `/login` sin contenido protegido |
| R4.1 | Vitest: `decideRedirect` y guardia; E2E: abrir `/` sin sesión | Redirige a `/login` |
| R4.2 | Vitest: `decideRedirect`; E2E: con sesión abrir `/login` y `/registro` | Redirige a `/` |
| R4.3 | E2E: recargar, y abrir un contexto nuevo con las cookies guardadas | Sigue en `/` sin pedir contraseña |
| R4.4 | Vitest: guardia con refresco fallido; E2E: borrar las cookies de sesión y navegar | Redirige a `/login` |
| R5.1 | Vitest: error de red simulado en registro y login | Mensaje "No se pudo conectar..." |
| R5.2 | Vitest: tras el fallo | Correo conservado, contraseña vacía |
| NF1 | Vitest: campo `type="password"`; E2E: la URL tras enviar no contiene la contraseña | Contraseña oculta y fuera de la URL |
| NF2 | Vitest: textos esperados en español; E2E: `lang="es"` y textos visibles | Todo en español |

## Trazabilidad

| Requisito | Cubierto por |
|-----------|--------------|
| R1 | `validation`, `errors`, `AuthForm`, `/registro`, config de Supabase |
| R2 | `validation`, `errors`, `AuthForm`, `/login` |
| R3 | Inicio + `CerrarSesion`, guardia, `redirects` |
| R4 | Guardia, `redirects`, clientes Supabase (`@supabase/ssr`) |
| R5 | `errors`, `AuthForm`, `/registro`, `/login` |
| NF1 | `AuthForm` (`type="password"`, POST) |
| NF2 | Todos los textos en español, `<html lang="es">`, `errors` |
