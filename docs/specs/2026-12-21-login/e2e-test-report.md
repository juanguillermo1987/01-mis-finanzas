# Reporte E2E: Login
2026-12-21 · Vuelta 1 · `npx playwright test e2e/login-plan.spec.ts`

## Resumen
3 pasados, 0 fallidos, 0 no verificables (13.6 s, 1 worker, Supabase local arriba).

## Caso 1 - Happy path: crear cuenta, ver la sesión y cerrarla: PASA
- Que paso: registro lleva a `/`, se ve "Hola, <correo>", "Cerrar sesión" y el formulario "Registrar gasto". Tras cerrar sesión la URL es `/login`; al volver atrás sigue en `/login` sin datos. La contraseña no aparece en ninguna URL ni petición.
- Causa: no aplica
- Accion recomendada: ninguna
- Requisito: R1.1, R3.1, R3.2, R3.3, NF1

## Caso 2 - Fallido: credenciales incorrectas al iniciar sesión: PASA
- Que paso: con contraseña incorrecta y con correo sin cuenta se muestra exactamente "Correo o contraseña incorrectos.". URL en `/login`, correo conservado, contraseña vacía, sin texto en inglés.
- Causa: no aplica
- Accion recomendada: ninguna
- Requisito: R2.2, R5.2, NF2

## Caso 3 - Fallido: abrir la app sin sesión: PASA
- Que paso: `/` sin sesión redirige a `/login`; con cookies borradas y recarga vuelve a `/login`; con sesión, `/login` redirige a `/`.
- Causa: no aplica
- Accion recomendada: ninguna
- Requisito: R4.1, R4.4, R4.2

## Observaciones (no son fallos)
- El log del servidor mostró `ECONNRESET: aborted` (uncaughtException) varias veces, al final de la corrida (probablemente al cerrar el navegador/servidor). No afectó ningún caso. Se anota por si se repite en uso normal.
- Huecos ya señalados en el plan: R5.1 sin caso E2E (cubierto por pruebas unitarias), R4.1 solo comprobable en `/`, y no se prueba una cookie realmente vencida.

## Siguiente paso
verify-implementation: no hay que regenerar tests ni corregir código. Se puede cerrar el loop (vuelta 1 de 3) y dejar a Juan los huecos del plan si quiere cubrirlos.
