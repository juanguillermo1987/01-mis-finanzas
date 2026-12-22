# Diseño: Login

> Estado: Aprobado
> Fecha: 2026-12-21
> Requisitos: `docs/specs/2026-12-21-login/requirements.md`

## Resumen

La app pone una puerta de entrada con correo y contraseña. El servicio que
guarda las cuentas y las sesiones es **Supabase local** (decisión de Juan): un
programa que corre en su propio equipo dentro de Docker (un "contenedor": una
caja aislada que ejecuta un programa sin instalarlo en Windows) y no envía
nada a internet (NF3). La app tiene tres piezas: **reglas** que validan y
traducen errores a español (sin depender de pantallas ni de Supabase), una
**guardia** que revisa la sesión antes de mostrar cualquier pantalla, y las
**pantallas** de crear cuenta, iniciar sesión e inicio con "Cerrar sesión".
Cubre R1 a R5 y NF1 a NF3.

Este diseño se parte de los requisitos nuevos y se construye desde cero, tarea
por tarea. El código de login que hay hoy en el repositorio se reemplaza por
completo (ver "Qué se reemplaza").

## Decisiones pendientes

> Ninguna bloquea tareas: el stack de login ya está decidido (Supabase local).
> Son las "Preguntas abiertas" de `requirements.md`, que Juan puede responder
> después sin cambiar este plan.

- **¿Cada cuenta debe ver solo sus propios gastos?** Hoy todas comparten los
  mismos datos (`data/`). Si la respuesta es sí, es otra feature. No se
  diseña aquí (está en "No incluye").
- **¿Es aceptable que haga falta Docker abierto para iniciar sesión?** El
  diseño lo asume así (consecuencia de Supabase local). Si no, habría que
  revisar el servicio.
- **¿Se usará desde otro equipo o celular?** Cambiaría dónde corre el
  servicio. El diseño asume un solo equipo.
- **Protección del endpoint de datos (`/api/rpc`):** los requisitos hablan de
  "pantallas". La guardia cubre todas las rutas, incluida esta, y como efecto
  una petición sin sesión recibe la redirección a `/login` en vez de datos.
  Si Juan prefiere que `/api/rpc` responda otro código, es un ajuste menor.

## Qué se reemplaza

Todo lo siguiente es el login actual (hecho con el spec anterior
`2026-12-17-autenticacion-supabase`, que se retira al construir). Se rehace
desde los requisitos nuevos; no se copia. Lo demás de la app no se toca.

| Pieza actual | Qué pasa | Nueva pieza |
|--------------|----------|-------------|
| `src/lib/auth/validate-credentials.ts` | Se reemplaza | `src/core/auth/validar-credenciales.ts` |
| `src/lib/auth/map-auth-error.ts` | Se reemplaza | `src/core/auth/traducir-error.ts` |
| `src/lib/auth/autenticar.ts` | Se reemplaza | `src/core/auth/servicio-auth.ts` |
| `src/lib/supabase/client.ts`, `src/lib/supabase-browser.ts` | Se reemplazan (el segundo solo reexporta) | `src/lib/supabase/navegador.ts` y `servidor.ts` |
| `src/proxy.ts` | Se reemplaza | `src/proxy.ts` (misma ruta, contenido nuevo) + `src/core/auth/decidir-ruta.ts` |
| `src/components/AuthForm.tsx`, `PantallaAuth.tsx` | Se reemplazan | `src/components/FormularioAuth.tsx` y páginas |
| `src/components/CerrarSesion.tsx` | Se reemplaza | `src/components/BarraSesion.tsx` |
| `src/app/login/page.tsx`, `src/app/registro/page.tsx`, `src/app/page.tsx` | Se reescriben | mismas rutas |
| `tests/auth/*` | Se reemplazan por pruebas nuevas junto a cada pieza | `tests/auth/*` |
| `supabase/config.jsonc` | Se ajusta (contraseña mínima 6 a 8) | mismo archivo |

Se conservan sin cambios: `src/components/Aplicacion.tsx` y todo lo de
gastos, `src/core/storage`, `src/app/api/rpc/route.ts`, `e2e/interfaz.spec.ts`
y `e2e/registro-de-gastos.spec.ts` (usan el login por sus textos y etiquetas,
que este diseño mantiene).

## Architecture

Tres capas, igual que el resto de la app: reglas (`src/core/auth`) que no
conocen pantallas ni Supabase; adaptadores (`src/lib/supabase`, `src/proxy.ts`)
que hablan con Supabase; pantallas (`src/app`, `src/components`).

```mermaid
flowchart LR
    N[Navegador] --> G[Guardia proxy.ts]
    G --> D[decidirRuta]
    G --> SB[(Supabase local en Docker)]
    G --> P[Pantallas]
    P --> F[FormularioAuth]
    F --> V[validarCredenciales]
    F --> S[servicio-auth]
    S --> T[traducirError]
    S --> SB
    P --> B[BarraSesion]
    B --> S
```

| Componente | Responsabilidad | Requisitos |
|------------|-----------------|------------|
| Servicio Supabase local (`supabase/config.jsonc`, `.env.local`) | Guarda cuentas y sesiones en el equipo; exige contraseña de 8+; no pide confirmar correo | R1.1, R1.3, NF3 |
| `validarCredenciales` | Revisa correo y contraseña antes de enviar y devuelve el mensaje por campo | R1.3, R1.4, R2.3, NF2 |
| `traducirError` | Convierte cualquier error del servicio en un mensaje en español; lo desconocido es "No se pudo conectar" | R1.2, R2.2, R5.1, NF2 |
| `servicio-auth` (`crearCuenta`, `iniciarSesion`, `cerrarSesion`) | Normaliza el correo, llama a Supabase y devuelve un resultado listo para mostrar; nunca lanza error | R1.1, R1.2, R2.1, R2.2, R3.2, R5.1 |
| `decidirRuta` | Regla pura: dado "hay sesión" y la ruta pedida, dice si pasa o a dónde redirige | R4.1, R4.2, R4.4 |
| Guardia (`src/proxy.ts`) y clientes Supabase | Antes de cada página, pregunta al servicio si la sesión es válida, la renueva en la cookie y aplica `decidirRuta`; marca las respuestas como no guardables | R3.3, R4.1, R4.2, R4.3, R4.4 |
| `FormularioAuth` | Formulario de correo y contraseña para crear cuenta e iniciar sesión; errores junto al campo; conserva correo, vacía contraseña | R1.2 a R1.4, R2.2, R2.3, R5.1, R5.2, NF1, NF2 |
| Páginas `/registro`, `/login` | Conectan el formulario con `servicio-auth` y llevan a `/` si sale bien | R1.1, R2.1 |
| `BarraSesion` y página `/` | Muestra "Hola, <correo>" y el botón "Cerrar sesión" | R3.1, R3.2 |

**Decisiones de diseño**

- **Reglas separadas de Supabase:** `servicio-auth` recibe el cliente de
  Supabase como parámetro, así se prueba con un cliente falso, sin Docker.
  Alternativa descartada: llamar a Supabase directo desde las pantallas;
  obliga a probar todo con el servicio encendido.
- **Guardia en `proxy.ts` (servidor), no en cada pantalla:** una sola puerta
  para todas las rutas presentes y futuras (R4.1); en el servidor, el
  contenido nunca llega al navegador sin sesión. Alternativa descartada:
  revisar la sesión dentro de cada página; fácil olvidarlo en una pantalla
  nueva.
- **Sesión validada con el servicio (`getUser`), no solo leyendo la cookie:**
  una cookie vencida o falsa no da acceso (R4.4). Alternativa descartada:
  confiar en la cookie; no detecta sesiones vencidas ni revocadas.
- **Sesión en cookie del navegador con la duración por defecto de Supabase:**
  sobrevive a recargar y a cerrar el navegador (R4.3) y respeta el supuesto de
  no fijar un tiempo propio. Alternativa descartada: guardarla en
  `localStorage` (almacén del navegador); el servidor no la vería y la guardia
  no podría protegerlas.
- **Respuestas con `Cache-Control: no-store`:** pide al navegador no guardar
  las páginas, para que "atrás" tras cerrar sesión pase otra vez por la guardia
  (R3.3). Alternativa descartada: solo borrar el estado en pantalla; el
  navegador podría mostrar la copia guardada.
- **Sin botón de "mostrar contraseña":** los requisitos piden mantenerla oculta
  (NF1); no se agrega nada que no se pida. Alternativa descartada: el ojito que
  hoy existe, por no estar en los requisitos.
- **Formulario con envío `post` y sin recarga:** aunque falle el JavaScript, el
  navegador nunca pone la contraseña en la dirección (NF1). Alternativa
  descartada: dejar el método por defecto (`get`), que sí la pondría en la URL.
- **Regla de 8 caracteres en dos lugares:** en `validarCredenciales` (mensaje
  inmediato) y en Supabase (`minimum_password_length = 8`), por si alguien
  llama al servicio saltándose la pantalla. Alternativa descartada: solo en la
  pantalla.
- **Correo en minúsculas y sin espacios en los bordes:** `servicio-auth` lo
  normaliza antes de enviarlo, para que `Ana@ejemplo.com` y `ana@ejemplo.com`
  sean la misma cuenta (supuesto de requisitos).

## Data Flow

Crear cuenta (R1.1, R1.2, R1.3, R1.4, R5):

```mermaid
sequenceDiagram
    actor J as Juan
    participant F as FormularioAuth
    participant V as validarCredenciales
    participant S as servicio-auth
    participant SB as Supabase local
    J->>F: correo y contraseña
    F->>V: validar
    V-->>F: errores por campo (si hay, se detiene)
    F->>S: crearCuenta(correo, contraseña)
    S->>SB: signUp
    SB-->>S: sesión creada, o error
    S-->>F: ok, o mensaje en español
    F-->>J: va a "/" o muestra el error y vacía la contraseña
```

Entrar a una pantalla (R4, R3.3):

```mermaid
sequenceDiagram
    actor J as Juan
    participant G as Guardia proxy.ts
    participant SB as Supabase local
    participant D as decidirRuta
    J->>G: pide una ruta (cookie de sesión si la hay)
    G->>SB: getUser (valida y renueva la sesión)
    SB-->>G: usuario o nada
    G->>D: hay sesión + ruta
    D-->>G: pasar, o redirigir a /login o /
    G-->>J: página o redirección (sin guardar en caché)
```

Cerrar sesión (R3.2): `BarraSesion` llama a `cerrarSesion` (signOut borra la
cookie), y lleva a `/login`. La página `/` lee el correo en el servidor con
`getUser` para mostrar "Hola, <correo>" (R3.1).

## Interfaces

### validarCredenciales

- **Entrada:** `correo: string`, `contrasena: string`, `modo: "registro" | "login"`.
- **Salida:** `{ correo?: string, contrasena?: string }` con el mensaje por
  campo; vacío si todo está bien.
- **Errores:** no lanza. En `login` solo exige que no estén vacíos (R2.3); en
  `registro` exige además formato de correo y 8+ caracteres (R1.3, R1.4).
- **Requisitos:** R1.3, R1.4, R2.3, NF2

### traducirError

- **Entrada:** el error tal como lo entrega Supabase o la red (tipo
  desconocido).
- **Salida:** `{ tipo: "correo_en_uso" | "credenciales" | "contrasena_corta" | "conexion", mensaje: string }`.
- **Errores:** no lanza; todo lo no reconocido es `conexion`.
- **Requisitos:** R1.2, R2.2, R5.1, NF2

### servicio-auth

- **Entrada:** un cliente de autenticación (el de Supabase, o uno falso en
  pruebas), más `correo` y `contrasena`.
- **Salida:** `{ ok: true }` o `{ ok: false, campos?: {...}, general?: string }`,
  con los mensajes ya en español.
- **Errores:** nunca lanza; una excepción de red se traduce como `conexion`.
  Supabase no siempre da error por correo repetido (a veces devuelve un usuario
  sin identidades): se trata también como `correo_en_uso`.
- **Requisitos:** R1.1, R1.2, R2.1, R2.2, R3.2, R5.1

### decidirRuta

- **Entrada:** `haySesion: boolean`, `ruta: string`.
- **Salida:** `"pasar"` o `{ redirigir: "/login" | "/" }`.
- **Errores:** no lanza. Públicas: `/login` y `/registro`; todo lo demás es
  protegido.
- **Requisitos:** R4.1, R4.2

### Pantallas

- `/registro` ("Crear cuenta") y `/login` ("Iniciar sesión"): campos "Correo
  electrónico" y "Contraseña", botón de envío, enlace a la otra pantalla.
- `/` (inicio): "Hola, <correo>", botón "Cerrar sesión" y la app de gastos.

## Data Models

El login no crea tablas propias: Supabase guarda cuentas y sesiones en su base
interna del equipo (esquema `auth`). La app solo usa estos datos:

| Entidad | Campo | Tipo | Reglas |
|---------|-------|------|--------|
| Cuenta | correo | texto | obligatorio, formato de correo, único sin distinguir mayúsculas |
| Cuenta | contraseña | texto | obligatoria, 8+ caracteres; Supabase guarda solo un resumen cifrado, nunca el texto |
| Sesión | cookies de Supabase (`sb-…-auth-token`) | texto | las crea y renueva Supabase; duración por defecto |

Configuración en `.env.local` (no se sube a git): `NEXT_PUBLIC_SUPABASE_URL`
(dirección local, `http://127.0.0.1:54421`) y `NEXT_PUBLIC_SUPABASE_ANON_KEY`
(clave pública del servicio local). Ejemplo con valores inventados:

```json
{ "correo": "ana@ejemplo.com", "contrasena": "claveDeEjemplo1" }
```

## Error Handling

| Situación | Comportamiento | Mensaje al usuario | Requisito |
|-----------|----------------|--------------------|-----------|
| Correo vacío | No llama al servicio; error junto al campo | "Escribe tu correo." | R1.4, R2.3 |
| Contraseña vacía | Igual | "Escribe tu contraseña." | R1.4, R2.3 |
| Correo sin formato (solo al crear cuenta) | Igual | "Escribe un correo válido." | R1.4 |
| Contraseña de menos de 8 (solo al crear cuenta) | Igual, junto al campo contraseña | "La contraseña debe tener al menos 8 caracteres." | R1.3 |
| Correo ya registrado | No crea otra cuenta; conserva el correo | "Ese correo ya tiene una cuenta. Inicia sesión." | R1.2 |
| Correo inexistente o contraseña incorrecta | Mismo resultado en ambos casos | "Correo o contraseña incorrectos." | R2.2 |
| Servicio apagado, sin red o error no previsto | No inicia sesión | "No se pudo conectar. Inténtalo de nuevo." | R5.1 |
| Cualquier fallo al crear cuenta o entrar | Conserva el correo, vacía la contraseña | (el del caso) | R5.2 |
| Sin sesión pide una pantalla protegida | Redirige a `/login` sin mostrar contenido | ninguno | R4.1 |
| Con sesión pide `/login` o `/registro` | Redirige a `/` | ninguno | R4.2 |
| Sesión vencida o cookies borradas | Se trata como sin sesión | ninguno | R4.4 |
| Vuelve atrás tras cerrar sesión | La guardia revisa de nuevo y redirige | ninguno | R3.3 |

## Unit Testing Strategy

- **Qué se prueba:** las reglas (`validarCredenciales`, `traducirError`,
  `servicio-auth`, `decidirRuta`) con Vitest y un cliente falso, sin Docker;
  los componentes (`FormularioAuth`, páginas, `BarraSesion`) con Testing
  Library; la guardia con un "usuario" simulado; y un recorrido completo en
  Chrome real (Playwright) contra Supabase local para lo que solo se ve de
  verdad: cookies, "atrás", reabrir el navegador, la URL y la red.
- **Casos por requisito:** cada criterio EARS tiene al menos una prueba.
- **Datos de prueba:** siempre inventados (`ana@ejemplo.com`,
  `claveDeEjemplo1`); en E2E, correos únicos por corrida.

| Requisito | Caso de prueba | Resultado esperado |
|-----------|----------------|--------------------|
| R1.1 | Cliente falso acepta `ana@ejemplo.com` / `claveDeEjemplo1` | `ok`; la pantalla navega a `/` |
| R1.2 | Cliente falso responde "correo ya existe"; también usuario sin identidades | Mensaje de correo en uso; correo conservado |
| R1.3 | Contraseña `corta12` (7) al crear cuenta | "La contraseña debe tener al menos 8 caracteres." junto al campo; no llama al servicio |
| R1.4 | Correo vacío, contraseña vacía, `ana@` | Mensaje de cada campo; no llama al servicio |
| R2.1 | Cliente falso acepta credenciales | `ok`; navega a `/` |
| R2.2 | Error "credenciales inválidas" (cuenta inexistente y clave mala) | Mismo "Correo o contraseña incorrectos." |
| R2.3 | Campos vacíos en login | "Escribe tu correo." / "Escribe tu contraseña." junto al campo |
| R3.1 | Página `/` con usuario simulado `ana@ejemplo.com` | Se ve "Hola, ana@ejemplo.com" y "Cerrar sesión" |
| R3.2 | Pulsar "Cerrar sesión" | Se llama a signOut y se navega a `/login` |
| R3.3 | E2E: entrar, cerrar sesión, "atrás" | Termina en `/login` sin datos de la app |
| R4.1 | `decidirRuta(false, "/")` y guardia sin usuario | Redirige a `/login` |
| R4.2 | `decidirRuta(true, "/login")` y `"/registro"` | Redirige a `/` |
| R4.3 | E2E: entrar, recargar y abrir una pestaña nueva con las mismas cookies | Sigue en `/` sin pedir credenciales |
| R4.4 | Guardia con "usuario nulo" y E2E borrando cookies | Redirige a `/login` |
| R5.1 | Cliente que lanza error de red o devuelve error desconocido | "No se pudo conectar. Inténtalo de nuevo." |
| R5.2 | Falla de cualquier tipo en el formulario | Correo igual, contraseña vacía |
| NF1 | Campo `type="password"`; E2E revisa la URL tras enviar | Contraseña no aparece en la URL |
| NF2 | Revisar textos de pantallas y mensajes | Sin texto en inglés (también mensajes de Supabase traducidos) |
| NF3 | E2E registra las peticiones de red | Todas van a `localhost` / `127.0.0.1` |

## Trazabilidad

| Requisito | Cubierto por |
|-----------|--------------|
| R1 | `validarCredenciales`, `traducirError`, `servicio-auth`, `FormularioAuth`, `/registro`, configuración Supabase |
| R2 | `validarCredenciales`, `traducirError`, `servicio-auth`, `FormularioAuth`, `/login` |
| R3 | `BarraSesion`, página `/`, `servicio-auth.cerrarSesion`, guardia (`no-store`) |
| R4 | `decidirRuta`, guardia `proxy.ts`, clientes Supabase |
| R5 | `traducirError`, `servicio-auth`, `FormularioAuth` |
| NF1 | `FormularioAuth` (campo oculto, envío `post`) |
| NF2 | `validarCredenciales`, `traducirError`, textos de pantallas |
| NF3 | Supabase local, `.env.local`, clientes Supabase |
