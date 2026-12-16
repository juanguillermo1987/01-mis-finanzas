# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Estado del proyecto

Proyecto de manejo de finanzas personales ("mis-finanzas"). Al crear este archivo el repositorio estaba vacío: no hay código, stack definido, ni sistema de control de versiones (no es un repo git todavía). El stack y la arquitectura se están definiendo.

**Cuando se defina el stack, actualiza este archivo** con:
- Comandos de instalación, ejecución, lint y tests (incluido cómo correr un solo test).
- La arquitectura general (capas, modelo de datos, flujo de datos) que requiera leer varios archivos para entenderse.

No inventes comandos ni estructura que no existan en el repo.

## Contexto del usuario

- El usuario (Juan) escribe en español; responde en español.
- Es un proyecto de finanzas personales: trata los datos financieros reales (movimientos, saldos, cuentas) como privados. No los subas a servicios externos ni los incluyas en commits; usa datos de ejemplo para pruebas y documentación.
