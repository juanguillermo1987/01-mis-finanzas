import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { FileStorage, type FsOps } from "@/core/storage/file-storage";
import { StorageError, type Datos } from "@/core/types";

const ejemplo: Datos = {
  categorias: [
    { id: "c1", nombre: "Comida" },
    { id: "c2", nombre: "Hogar" },
  ],
  gastos: [
    { id: "g1", monto: 25000, fecha: "2026-12-10", categoria_id: "c1", medio_pago: "debito" },
    { id: "g2", monto: 80000, fecha: "2026-12-05", categoria_id: "c2", medio_pago: "credito" },
    { id: "g3", monto: 10000, fecha: "2026-12-01", categoria_id: "c1", medio_pago: "efectivo" },
  ],
};

let dir: string;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "finanzas-"));
});
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

describe("R5.1 persistencia", () => {
  it("5 registros sobreviven a reabrir desde cero, con monto entero", () => {
    const file = path.join(dir, "datos.json");
    new FileStorage(file).save(ejemplo);
    const reabierto = new FileStorage(file).load();
    expect(reabierto.gastos.length + reabierto.categorias.length).toBe(5);
    expect(reabierto).toEqual(ejemplo);
    expect(reabierto.gastos[0].monto).toBe(25000);
    expect(Number.isInteger(reabierto.gastos[0].monto)).toBe(true);
  });

  it("sobrevive a un proceso nuevo", () => {
    const file = path.join(dir, "datos.json");
    new FileStorage(file).save(ejemplo);
    const script = `const fs=require('fs');const d=JSON.parse(fs.readFileSync(process.argv[1],'utf8'));console.log(d.gastos.length+d.categorias.length, d.gastos[0].monto, typeof d.gastos[0].monto)`;
    const r = spawnSync(process.execPath, ["-e", script, file], { encoding: "utf8" });
    expect(r.stdout.trim()).toBe("5 25000 number");
  });

  it("almacenamiento vacío devuelve listas vacías", () => {
    expect(new FileStorage(path.join(dir, "no.json")).load()).toEqual({ gastos: [], categorias: [] });
  });
});

describe("R5.2 fallo de escritura", () => {
  it("devuelve error y no cambia lo ya guardado", () => {
    const file = path.join(dir, "datos.json");
    new FileStorage(file).save(ejemplo);
    const malo: FsOps = {
      readFileSync: (p) => fs.readFileSync(p, "utf8"),
      existsSync: (p) => fs.existsSync(p),
      mkdirSync: () => {},
      writeFileSync: () => {
        throw new Error("disco lleno");
      },
      renameSync: (a, b) => fs.renameSync(a, b),
    };
    const s = new FileStorage(file, malo);
    expect(() => s.save({ gastos: [], categorias: [] })).toThrow(StorageError);
    expect(new FileStorage(file).load()).toEqual(ejemplo);
  });

  it("fallo a mitad (rename) no corrompe el archivo original", () => {
    const file = path.join(dir, "datos.json");
    new FileStorage(file).save(ejemplo);
    const malo: FsOps = {
      readFileSync: (p) => fs.readFileSync(p, "utf8"),
      existsSync: (p) => fs.existsSync(p),
      mkdirSync: () => {},
      writeFileSync: (p, d) => fs.writeFileSync(p, d),
      renameSync: () => {
        throw new Error("falla");
      },
    };
    expect(() => new FileStorage(file, malo).save({ gastos: [], categorias: [] })).toThrow(StorageError);
    expect(new FileStorage(file).load()).toEqual(ejemplo);
  });
});

describe("R5.3 sin envíos a servicios externos", () => {
  it("guardar y leer los 5 registros no abre conexiones de red", async () => {
    const net = await import("node:net");
    const conexiones: unknown[] = [];
    const orig = net.Socket.prototype.connect;
    net.Socket.prototype.connect = function (this: import("node:net").Socket, ...a: unknown[]) {
      conexiones.push(a);
      return orig.apply(this, a as never);
    } as never;
    const f = vi.fn();
    const origFetch = globalThis.fetch;
    globalThis.fetch = f as never;
    try {
      const file = path.join(dir, "datos.json");
      new FileStorage(file).save(ejemplo);
      new FileStorage(file).load();
    } finally {
      net.Socket.prototype.connect = orig;
      globalThis.fetch = origFetch;
    }
    expect(conexiones).toHaveLength(0);
    expect(f).not.toHaveBeenCalled();
  });

  it("el código de almacenamiento no usa red", () => {
    const src = ["file-storage.ts", "storage.ts"]
      .map((f) => fs.readFileSync(path.join(__dirname, "../src/core/storage", f), "utf8"))
      .join("\n");
    expect(src).not.toMatch(/fetch\(|node:https?|node:net|XMLHttpRequest|WebSocket/);
  });
});
