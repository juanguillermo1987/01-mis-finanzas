// Mide NF1 (registrar un gasto típico) y R5.3 (peticiones de red) en un Chrome real (headless)
// contra la app real (next start) con datos de ejemplo. Requiere `npm run build` antes.
// Uso: node scripts/verificar-navegador.mjs   (CHROME_PATH opcional)
import { spawn, execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import puppeteer from "puppeteer-core";

const chromePath = process.env.CHROME_PATH ?? [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find((p) => fs.existsSync(p));
if (!chromePath) throw new Error("No encontré Chrome/Edge; define CHROME_PATH");

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nav-"));
const port = 3779;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], {
  env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", FINANZAS_DATA_FILE: path.join(dir, "datos.json"), FINANZAS_HOY: "2026-12-10" },
  stdio: "ignore",
});
let browser;
let codigo = 1;
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${port}`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
  browser = await puppeteer.launch({ executablePath: chromePath, headless: true, userDataDir: path.join(dir, "perfil") });
  const page = await browser.newPage();
  const peticiones = [];
  const cdp = await page.createCDPSession();
  await cdp.send("Network.enable");
  cdp.on("Network.requestWillBeSent", (e) => peticiones.push(e.request.url));
  await page.goto(`http://localhost:${port}/`, { waitUntil: "networkidle0" });
  await page.waitForSelector('form[aria-label="Registrar gasto"] option:nth-child(2)');

  const interacciones = { cambios: 0, envios: 0 };
  await page.exposeFunction("__cuenta", (t) => { interacciones[t]++; });
  await page.evaluate(() => {
    document.addEventListener("change", () => window.__cuenta("cambios"));
    document.addEventListener("submit", () => window.__cuenta("envios"));
  });

  const form = 'form[aria-label="Registrar gasto"]';
  await page.type(`${form} input[inputmode="numeric"]`, "25000"); // escribir el monto no cuenta
  const t0 = performance.now();
  const [selCategoria, selMedio] = await page.$$(`${form} select`);
  await selCategoria.select(await page.$eval(`${form} option:nth-child(2)`, (o) => o.value)); // 1ª categoría
  await selMedio.select("debito");
  await page.click(`${form} button[type=submit]`);
  await page.waitForFunction(() => document.querySelector('ul[aria-label="Lista de gastos"]')?.textContent.includes("25000"));
  const ms = performance.now() - t0;
  const total = await page.$eval("[data-testid=total]", (e) => e.textContent);
  const fecha = await page.$eval(`${form} input[type=date]`, (e) => e.value);

  const externas = peticiones.filter((u) => { try { const h = new URL(u).hostname; return !["localhost", "127.0.0.1", "[::1]", ""].includes(h) && !u.startsWith("data:") && !u.startsWith("blob:"); } catch { return false; } });
  const nInter = interacciones.cambios + interacciones.envios;
  console.log(`NF1: registrar un gasto (sin contar el monto) = ${ms.toFixed(0)} ms (límite 10000), ${nInter} interacciones (límite 4: ${interacciones.cambios} cambios + ${interacciones.envios} envío), fecha precargada ${fecha}, total en resumen ${total}`);
  console.log(`R5.3: ${peticiones.length} peticiones del navegador, ${externas.length} a destinos no locales`);
  externas.forEach((u) => console.log("  EXTERNA: " + u));
  codigo = ms < 10000 && nInter <= 4 && total === "25000" && externas.length === 0 && peticiones.length > 0 ? 0 : 1;
} finally {
  await browser?.close().catch(() => {});
  try { execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: "ignore" }); } catch {}
  fs.rmSync(dir, { recursive: true, force: true });
}
process.exit(codigo);
