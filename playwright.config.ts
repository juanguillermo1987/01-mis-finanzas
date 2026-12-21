import { defineConfig } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

// Los E2E usan su propio archivo de datos en una carpeta temporal: nunca tocan `data/`.
// Se fija una sola vez (los workers heredan la variable) y cada corrida parte vacía.
if (!process.env.E2E_DATA_FILE) {
  const carpeta = path.join(tmpdir(), `mis-finanzas-e2e-${Date.now()}`);
  mkdirSync(carpeta, { recursive: true });
  process.env.E2E_DATA_FILE = path.join(carpeta, "datos.json");
}

const PUERTO = 3100; // distinto de 3000 para no reutilizar un `npm run dev` con datos reales

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  workers: 1,
  reporter: "list",
  use: { baseURL: `http://localhost:${PUERTO}`, channel: "chrome", trace: "retain-on-failure" },
  webServer: {
    command: `npm run dev -- -p ${PUERTO}`,
    url: `http://localhost:${PUERTO}/login`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { FINANZAS_DATA_FILE: process.env.E2E_DATA_FILE! },
  },
});
