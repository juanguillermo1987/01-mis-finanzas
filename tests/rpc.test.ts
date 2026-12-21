import { describe, it, expect } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

describe("ruta /api/rpc (regresión: el navegador manda null por JSON)", () => {
  it("resumen sin mes (args [null]) devuelve el mes de hoy", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rpc-"));
    process.env.FINANZAS_DATA_FILE = path.join(dir, "datos.json");
    process.env.FINANZAS_HOY = "2026-12-10";
    try {
      const { POST } = await import("@/app/api/rpc/route");
      const llamar = async (metodo: string, ...args: unknown[]) =>
        (await POST(new Request("http://x/api/rpc", { method: "POST", body: JSON.stringify({ metodo, args }) }))).json();
      const r = await llamar("resumen", undefined);
      expect(r.mes).toBe("2026-12");
      expect(r.total).toBe(0);
      expect(await llamar("hoy")).toBe("2026-12-10");
    } finally {
      delete process.env.FINANZAS_DATA_FILE;
      delete process.env.FINANZAS_HOY;
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
