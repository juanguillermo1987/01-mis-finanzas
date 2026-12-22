// Verifica R5.3 y NF2 contra la app real (next start) con datos de ejemplo.
// Uso: npm run build && node scripts/verificar-red.mjs
// Requiere Supabase local arriba (npm run db:start): /api/rpc exige sesión, así que el script
// se registra con una cuenta de ejemplo en un Chrome real y llama a la API con esa sesión.
import { spawn, execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium } from "@playwright/test";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verif-"));
const file = path.join(dir, "datos.json");
const cats = ["Comida", "Transporte", "Hogar", "Salud", "Ocio", "Otros"].map((nombre, i) => ({ id: "c" + i, nombre }));
const medios = ["efectivo", "debito", "credito"];
const gastos = Array.from({ length: 5000 }, (_, i) => ({
  id: "g" + i, monto: 1000 + ((i * 7919) % 90000),
  fecha: `2026-${String((i % 12) + 1).padStart(2, "0")}-${String((i % 28) + 1).padStart(2, "0")}`,
  categoria_id: "c" + (i % 6), medio_pago: medios[i % 3],
}));
fs.writeFileSync(file, JSON.stringify({ categorias: cats, gastos, categorias_sembradas: true }));

const port = 3777;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], {
  env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", FINANZAS_DATA_FILE: file, FINANZAS_HOY: "2026-12-10" },
  stdio: "ignore",
});
const base = `http://localhost:${port}`;
let browser;
let page;
// fetch dentro de la página: lleva las cookies de sesión (same-origin).
const rpc = (metodo, ...args) =>
  page.evaluate(async ({ metodo, args }) => {
    const res = await fetch("/api/rpc", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ metodo, args }) });
    return res.json();
  }, { metodo, args });
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`${base}/login`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
  browser = await chromium.launch({ channel: "chrome" });
  page = await browser.newPage();
  await page.goto(`${base}/registro`);
  await page.getByRole("textbox", { name: "Correo electrónico" }).fill(`verif.${Date.now()}@example.com`);
  await page.getByRole("textbox", { name: "Contraseña" }).fill("PruebaVerif-2026!");
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await page.waitForURL(`${base}/`);
  await rpc("guardarGasto", { monto: 25000, fecha: "2026-12-10", categoria_id: "c0", medio_pago: "debito" });
  const t0 = performance.now();
  const r = await rpc("resumen");
  const ms = performance.now() - t0;
  console.log(`NF2: resumen de 5000 gastos por HTTP real = ${ms.toFixed(0)} ms (total ${r.total})`);
  // Monitor de red: conexiones del proceso del servidor y sus hijos
  const out = execSync("netstat -ano -p tcp", { encoding: "utf8" });
  const pids = new Set([String(server.pid)]);
  try {
    const hijos = execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter \\"ParentProcessId=${server.pid}\\").ProcessId"`, { encoding: "utf8" }).match(/\d+/g) ?? [];
    hijos.forEach((p) => pids.add(p));
  } catch {}
  const propias = out.split("\n").filter((l) => pids.has(l.trim().split(/\s+/).pop())).length;
  console.log(`(control: ${propias} conexiones/puertos del servidor vistos por netstat)`);
  const externas = out.split("\n").filter((l) => {
    const c = l.trim().split(/\s+/);
    if (c.length < 5 || !pids.has(c[c.length - 1])) return false;
    const remoto = c[2] ?? "";
    return !/^(127\.0\.0\.1|\[::1\]|0\.0\.0\.0|\[::\]|\*)/.test(remoto);
  });
  console.log(`R5.3: conexiones TCP del servidor (pids ${[...pids]}) a destinos no locales: ${externas.length}`);
  externas.forEach((l) => console.log("  " + l.trim()));
  process.exitCode = ms < 2000 && externas.length === 0 && propias > 0 ? 0 : 1;
} finally {
  try { await browser?.close(); } catch {}
  try { execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: "ignore" }); } catch {}
  fs.rmSync(dir, { recursive: true, force: true });
}
