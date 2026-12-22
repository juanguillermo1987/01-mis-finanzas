import { describe, it, expect } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { FileStorage } from "@/core/storage/file-storage";
import { resumenDelMes } from "@/core/resumen";
import { datosDeEjemplo } from "./helpers";


describe("NF2: 5.000 gastos", () => {
  it("leer del almacenamiento y calcular el resumen de un mes tarda menos de 2 s", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "perf-"));
    try {
      const file = path.join(dir, "datos.json");
      new FileStorage(file).save(datosDeEjemplo(5000));
      const t0 = performance.now();
      const r = resumenDelMes(new FileStorage(file), "2026-12-10");
      const ms = performance.now() - t0;
      console.log(`NF2: leer 5000 gastos y calcular resumen = ${ms.toFixed(1)} ms`);
      expect(ms).toBeLessThan(2000);
      expect(r.total).toBeGreaterThan(0);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
