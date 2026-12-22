import { describe, it, expect } from "vitest";
import { MemoryStorage } from "@/core/storage/file-storage";
import { listarCategorias } from "@/core/categorias";
import { evaluarGasto, guardarGasto, validarGasto, type EntradaGasto } from "@/core/gastos";
import type { Gasto } from "@/core/types";

function nuevo() {
  const s = new MemoryStorage();
  const cats = listarCategorias(s);
  const comida = cats.find((c) => c.nombre === "Comida")!.id;
  const hogar = cats.find((c) => c.nombre === "Hogar")!.id;
  return { s, cats, comida, hogar };
}
const base = (comida: string): EntradaGasto => ({ monto: 25000, fecha: "2026-12-10", categoria_id: comida, medio_pago: "debito" });
const guardados = (s: MemoryStorage) => s.load().gastos;

describe("T4 validación (R1.4, R1.5)", () => {
  it("monto vacío, 0 y -5 se rechazan señalando 'monto'", () => {
    const { cats, comida } = nuevo();
    for (const m of ["", 0, -5, null, undefined, "abc", 10.5]) {
      const r = validarGasto({ ...base(comida), monto: m as never }, cats);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error.map((e) => e.campo)).toContain("monto");
    }
  });
  it("sin categoría y sin medio indican el campo", () => {
    const { cats, comida } = nuevo();
    const a = validarGasto({ ...base(comida), categoria_id: undefined }, cats);
    const b = validarGasto({ ...base(comida), medio_pago: undefined }, cats);
    expect(!a.ok && a.error.map((e) => e.campo)).toEqual(["categoria"]);
    expect(!b.ok && b.error.map((e) => e.campo)).toEqual(["medio_pago"]);
  });
  it("gasto válido pasa", () => {
    const { cats, comida } = nuevo();
    expect(validarGasto(base(comida), cats).ok).toBe(true);
  });
});

describe("T5 fecha futura y duplicado (R1.6, R1.7)", () => {
  const hoy = "2026-12-10";
  const v = (c: string, o = {}) => ({ monto: 25000, fecha: "2026-12-10", categoria_id: c, medio_pago: "debito" as const, ...o });
  it("fecha futura pide confirmación; hoy no; con confirmación queda listo", () => {
    const { comida } = nuevo();
    expect(evaluarGasto(v(comida, { fecha: "2026-12-11" }), [], hoy)).toEqual({ estado: "requiere_confirmacion", avisos: ["fecha_futura"] });
    expect(evaluarGasto(v(comida), [], hoy)).toEqual({ estado: "listo" });
    expect(evaluarGasto(v(comida, { fecha: "2026-12-11" }), [], hoy, { fechaFutura: true })).toEqual({ estado: "listo" });
  });
  it("duplicado se avisa; monto distinto no; con confirmación listo", () => {
    const { comida } = nuevo();
    const ex: Gasto[] = [{ id: "x", ...v(comida) }];
    expect(evaluarGasto(v(comida), ex, hoy)).toEqual({ estado: "requiere_confirmacion", avisos: ["duplicado"] });
    expect(evaluarGasto(v(comida, { monto: 25001 }), ex, hoy)).toEqual({ estado: "listo" });
    expect(evaluarGasto(v(comida), ex, hoy, { duplicado: true })).toEqual({ estado: "listo" });
  });
});

describe("T6 guardar gasto", () => {
  const hoy = "2026-12-10";
  it("R1.1 guarda y aparece; inválidos no quedan", () => {
    const { s, comida } = nuevo();
    const r = guardarGasto(s, base(comida), { hoy });
    expect(r.ok).toBe(true);
    expect(guardados(s)).toMatchObject([{ monto: 25000, fecha: "2026-12-10", categoria_id: comida, medio_pago: "debito" }]);
    const m0 = guardarGasto(s, { ...base(comida), monto: 0 }, { hoy });
    const sc = guardarGasto(s, { ...base(comida), categoria_id: null }, { hoy });
    expect(!m0.ok && m0.error.tipo).toBe("validacion");
    expect(!sc.ok && sc.error.tipo).toBe("validacion");
    expect(guardados(s)).toHaveLength(1);
  });
  it("R1.3 crédito por el monto completo en su fecha", () => {
    const { s, hogar } = nuevo();
    guardarGasto(s, { monto: 80000, fecha: "2026-12-05", categoria_id: hogar, medio_pago: "credito" }, { hoy });
    expect(guardados(s)).toMatchObject([{ monto: 80000, fecha: "2026-12-05", medio_pago: "credito" }]);
  });
  it("R1.6 fecha futura exige confirmación", () => {
    const { s, comida } = nuevo();
    const f = { ...base(comida), fecha: "2026-12-11" };
    const r = guardarGasto(s, f, { hoy });
    expect(!r.ok && r.error.tipo).toBe("fecha_futura_sin_confirmar");
    expect(guardados(s)).toHaveLength(0);
    expect(guardarGasto(s, f, { hoy, confirmaciones: { fechaFutura: true } }).ok).toBe(true);
    expect(guardados(s)).toHaveLength(1);
  });
  it("R1.7 duplicado exige confirmación", () => {
    const { s, comida } = nuevo();
    guardarGasto(s, base(comida), { hoy });
    const r = guardarGasto(s, base(comida), { hoy });
    expect(!r.ok && r.error.tipo).toBe("duplicado_sin_confirmar");
    expect(guardados(s)).toHaveLength(1);
    expect(guardarGasto(s, base(comida), { hoy, confirmaciones: { duplicado: true } }).ok).toBe(true);
    expect(guardados(s)).toHaveLength(2);
  });
  it("R5.2 fallo de guardado devuelve error y no guarda", () => {
    const { s, comida } = nuevo();
    s.fallar = true;
    const r = guardarGasto(s, base(comida), { hoy });
    expect(!r.ok && r.error.tipo).toBe("almacenamiento");
    s.fallar = false;
    expect(guardados(s)).toHaveLength(0);
  });
});
