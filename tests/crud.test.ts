import { describe, it, expect } from "vitest";
import { MemoryStorage } from "@/core/storage/file-storage";
import { listarCategorias } from "@/core/categorias";
import { editarGasto, eliminarGasto, listarGastos, MSG_LISTA_VACIA } from "@/core/gastos-crud";
import type { Datos, Gasto } from "@/core/types";

function setup() {
  const s = new MemoryStorage();
  const cats = listarCategorias(s);
  const comida = cats.find((c) => c.nombre === "Comida")!.id;
  const datos: Datos = s.load();
  const mk = (id: string, monto: number, fecha: string, medio: Gasto["medio_pago"] = "debito"): Gasto => ({
    id, monto, fecha, categoria_id: comida, medio_pago: medio,
  });
  return { s, comida, datos, mk };
}

describe("R2.1 listar", () => {
  it("orden 12-10, 12-05, 12-01 con todos los campos", () => {
    const { s, datos, mk } = setup();
    datos.gastos = [mk("a", 1000, "2026-12-01"), mk("b", 25000, "2026-12-10"), mk("c", 3000, "2026-12-05", "credito")];
    s.save(datos);
    const l = listarGastos(s);
    expect(l.gastos.map((g) => g.fecha)).toEqual(["2026-12-10", "2026-12-05", "2026-12-01"]);
    expect(l.gastos[0]).toMatchObject({ monto: 25000, categoria: "Comida", medio_pago: "debito", fecha: "2026-12-10" });
    expect(l.mensaje).toBeUndefined();
  });
});

describe("R2.2 editar", () => {
  function conGasto() {
    const x = setup();
    x.datos.gastos = [x.mk("g1", 25000, "2026-12-10")];
    x.s.save(x.datos);
    const entrada = { monto: 25000, fecha: "2026-12-10", categoria_id: x.comida, medio_pago: "debito" };
    return { ...x, entrada };
  }
  it("monto vacío, 0 y -5 se rechazan en 'monto' y no cambia nada", () => {
    const { s, entrada } = conGasto();
    for (const m of ["", 0, -5]) {
      const r = editarGasto(s, "g1", { ...entrada, monto: m });
      expect(!r.ok && r.error.tipo === "validacion" && r.error.errores.map((e) => e.campo)).toContain("monto");
    }
    expect(s.load().gastos[0].monto).toBe(25000);
  });
  it("sin categoría o sin medio se rechaza indicando el campo", () => {
    const { s, entrada } = conGasto();
    const a = editarGasto(s, "g1", { ...entrada, categoria_id: "" });
    const b = editarGasto(s, "g1", { ...entrada, medio_pago: "" });
    expect(!a.ok && a.error.tipo === "validacion" && a.error.errores[0].campo).toBe("categoria");
    expect(!b.ok && b.error.tipo === "validacion" && b.error.errores[0].campo).toBe("medio_pago");
    expect(s.load().gastos[0]).toMatchObject({ monto: 25000, medio_pago: "debito" });
  });
  it("con monto 30000 queda guardado y la lista lo muestra", () => {
    const { s, entrada } = conGasto();
    expect(editarGasto(s, "g1", { ...entrada, monto: 30000 }).ok).toBe(true);
    expect(listarGastos(new MemoryStorage(s.load())).gastos[0].monto).toBe(30000);
  });
  it("gasto inexistente da error", () => {
    const { s, entrada } = conGasto();
    const r = editarGasto(s, "nope", entrada);
    expect(!r.ok && r.error.tipo).toBe("inexistente");
  });
});

describe("R2.3 eliminar y R2.4 vacío", () => {
  it("sin confirmar no hace nada; confirmando lo quita; luego lista vacía con mensaje", () => {
    const { s, datos, mk } = setup();
    datos.gastos = [mk("g1", 25000, "2026-12-10")];
    s.save(datos);
    const a = eliminarGasto(s, "g1", false);
    expect(a.ok && a.valor.eliminado).toBe(false);
    expect(listarGastos(s).gastos).toHaveLength(1);
    const b = eliminarGasto(s, "g1", true);
    expect(b.ok && b.valor.eliminado).toBe(true);
    const l = listarGastos(s);
    expect(l.gastos).toEqual([]);
    expect(l.mensaje).toBe(MSG_LISTA_VACIA);
  });
  it("sin gastos desde el inicio también da el mensaje", () => {
    expect(listarGastos(new MemoryStorage()).mensaje).toBe("Registra tu primer gasto");
  });
});
