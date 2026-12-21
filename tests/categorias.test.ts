import { describe, it, expect } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { FileStorage } from "@/core/storage/file-storage";
import { MemoryStorage } from "@/core/storage/file-storage";
import { crearCategoria, eliminarCategoria, listarCategorias, MSG_CON_GASTOS } from "@/core/categorias";

const nombres = (s: MemoryStorage) => listarCategorias(s).map((c) => c.nombre);

describe("R3.1 categorías iniciales", () => {
  it("almacenamiento vacío devuelve exactamente las 6", () => {
    expect(nombres(new MemoryStorage())).toEqual(["Comida", "Transporte", "Hogar", "Salud", "Ocio", "Otros"]);
  });
  it("no se duplican al listar de nuevo", () => {
    const s = new MemoryStorage();
    listarCategorias(s);
    expect(listarCategorias(s)).toHaveLength(6);
  });
});

describe("R3.2 crear", () => {
  it("'Mascotas' aparece y persiste tras reabrir", () => {
    const s = new MemoryStorage();
    const r = crearCategoria(s, "Mascotas");
    expect(r.ok).toBe(true);
    expect(nombres(s)).toContain("Mascotas");
    const reabierto = new MemoryStorage(s.load());
    expect(nombres(reabierto)).toContain("Mascotas");
    expect(nombres(reabierto)).toHaveLength(7);
  });
});

describe("R3.3 rechazos", () => {
  it("vacío y repetido se distinguen y la lista no cambia", () => {
    const s = new MemoryStorage();
    const antes = nombres(s);
    const a = crearCategoria(s, "");
    const b = crearCategoria(s, "comida");
    expect(a.ok === false && a.error.tipo).toBe("nombre_vacio");
    expect(b.ok === false && b.error.tipo).toBe("nombre_repetido");
    expect(nombres(s)).toEqual(antes);
  });
  it("solo espacios es vacío", () => {
    const r = crearCategoria(new MemoryStorage(), "   ");
    expect(r.ok === false && r.error.tipo).toBe("nombre_vacio");
  });
});

describe("R3.4 borrar", () => {
  it("con gastos se impide con mensaje; sin gastos funciona", () => {
    const s = new MemoryStorage();
    const cats = listarCategorias(s);
    const comida = cats.find((c) => c.nombre === "Comida")!;
    const datos = s.load();
    datos.gastos.push({ id: "g1", monto: 25000, fecha: "2026-12-10", categoria_id: comida.id, medio_pago: "debito" });
    s.save(datos);
    const r = eliminarCategoria(s, comida.id);
    expect(r.ok === false && r.error.tipo).toBe("con_gastos");
    expect(r.ok === false && r.error.mensaje).toBe(MSG_CON_GASTOS);
    expect(nombres(s)).toContain("Comida");
    const ocio = cats.find((c) => c.nombre === "Ocio")!;
    expect(eliminarCategoria(s, ocio.id).ok).toBe(true);
    expect(nombres(s)).not.toContain("Ocio");
  });
});

describe("R3.2 persistencia en disco real", () => {
  it("'Mascotas' sigue tras reabrir FileStorage desde cero", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cat-"));
    try {
      const file = path.join(dir, "datos.json");
      crearCategoria(new FileStorage(file), "Mascotas");
      const reabierto = listarCategorias(new FileStorage(file)).map((c) => c.nombre);
      expect(reabierto).toContain("Mascotas");
      expect(reabierto).toHaveLength(7);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("borde: borrar todas las categorías", () => {
  it("no se vuelven a sembrar las iniciales", () => {
    const s = new MemoryStorage();
    for (const c of listarCategorias(s)) eliminarCategoria(s, c.id);
    expect(listarCategorias(s)).toEqual([]);
  });
});
