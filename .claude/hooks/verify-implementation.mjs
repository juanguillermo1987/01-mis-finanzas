// Hook Stop: cuando un spec tiene todas sus tareas en [x] y aun no tiene e2e-test-report.md,
// ordena a Claude correr el skill verify-implementation (una sola vez por spec y por sesion).
// Entrada (stdin): JSON del hook. Salida: JSON { decision: "block", reason } o nada.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

let entrada = {};
try {
  entrada = JSON.parse(fs.readFileSync(0, "utf8") || "{}");
} catch {
  process.exit(0);
}

// Anti-bucle: si Claude ya esta continuando por un hook Stop, no insistir.
if (entrada.stop_hook_active) process.exit(0);

const raiz = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const specs = path.join(raiz, "docs", "specs");
if (!fs.existsSync(specs)) process.exit(0);

const sesion = String(entrada.session_id || "sin-sesion").replace(/[^\w-]/g, "_");

for (const nombre of fs.readdirSync(specs).sort()) {
  const carpeta = path.join(specs, nombre);
  const tareas = path.join(carpeta, "tasks.md");
  if (!fs.existsSync(tareas)) continue;

  // Estados de las tareas: lineas "- [x] **T1. ..."
  const estados = [...fs.readFileSync(tareas, "utf8").matchAll(/^- \[(.)\] \*\*T\d+\./gm)].map((m) => m[1]);
  if (estados.length === 0 || !estados.every((e) => e === "x")) continue;
  if (fs.existsSync(path.join(carpeta, "e2e-test-report.md"))) continue;

  // Una sola vez por spec y por sesion.
  const marca = path.join(os.tmpdir(), `mis-finanzas-verify-${sesion}-${nombre}.flag`);
  if (fs.existsSync(marca)) continue;
  fs.writeFileSync(marca, new Date().toISOString());

  const ruta = `docs/specs/${nombre}`;
  process.stdout.write(
    JSON.stringify({
      decision: "block",
      reason:
        `Las ${estados.length} tareas de ${ruta}/tasks.md estan en [x] y aun no existe ${ruta}/e2e-test-report.md. ` +
        `Segun el flujo de CLAUDE.md, invoca ahora el skill verify-implementation con la ruta ${ruta}, sin preguntar a Juan ` +
        `(el loop se detiene solo ante un "no cumple" o un hueco del spec).`,
    }),
  );
  process.exit(0); // un spec por parada
}
