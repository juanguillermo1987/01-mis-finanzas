import { describe, it, expect } from "vitest";
import { MemoryStorage } from "@/core/storage/file-storage";
import { listarCategorias } from "@/core/categorias";
import { resumenDelMes } from "@/core/resumen";
import type { Gasto } from "@/core/types";

function setup(gastos: Array<[number, string, string, Gasto["medio_pago"]]>) {
  const s = new MemoryStorage();
  const cats = listarCategorias(s);
  const id = (n: string) => cats.find((c) => c.nombre === n)!.id;
  const d = s.load();
  d.gastos = gastos.map(([monto, cat, fecha, medio_pago], i) => ({
    id: "g" + i, monto, fecha, categoria_id: id(cat), medio_pago,
  }));
  s.save(d);
  return s;
}
const hoy = "2026-12-10";

describe("resumen del mes", () => {
  it("R4.1 sin mes indicado usa el mes de hoy", () => {
    const r = resumenDelMes(setup([[25000, "Comida", "2026-12-05", "debito"]]), hoy);
    expect(r).toMatchObject({ mes: "2026-12", total: 25000 });
  });
  it("R4.2 totales por categoría y medio; R4.6 las sumas coinciden", () => {
    const r = resumenDelMes(
      setup([
        [25000, "Comida", "2026-12-03", "debito"],
        [80000, "Hogar", "2026-12-05", "credito"],
        [10000, "Comida", "2026-12-07", "efectivo"],
      ]),
      hoy,
    );
    expect(r.porCategoria).toEqual({ Comida: 35000, Hogar: 80000 });
    expect(r.porMedio).toEqual({ debito: 25000, credito: 80000, efectivo: 10000 });
    const sum = (o: Record<string, number | undefined>) => Object.values(o).reduce((a, b) => (a ?? 0) + (b ?? 0), 0);
    expect(sum(r.porCategoria)).toBe(r.total);
    expect(sum(r.porMedio)).toBe(r.total);
    expect(r.total).toBe(115000);
  });
  it("R4.3 cada gasto cae en su mes (límites 11-30 y 12-01)", () => {
    const s = setup([
      [12000, "Ocio", "2026-11-30", "efectivo"],
      [25000, "Comida", "2026-12-01", "debito"],
    ]);
    const nov = resumenDelMes(s, hoy, "2026-11");
    expect(nov.total).toBe(12000);
    expect(nov.porCategoria).toEqual({ Ocio: 12000 });
    expect(resumenDelMes(s, hoy, "2026-12").total).toBe(25000);
    const sumas = (r: ReturnType<typeof resumenDelMes>) => [
      Object.values(r.porCategoria).reduce((a, b) => a + b, 0),
      Object.values(r.porMedio).reduce((a, b) => a + (b ?? 0), 0),
    ];
    expect(sumas(nov)).toEqual([12000, 12000]);
  });
  it("R4.4 mes sin gastos: total 0 y mensaje", () => {
    const r = resumenDelMes(setup([[25000, "Comida", "2026-12-05", "debito"]]), hoy, "2026-01");
    expect(r.total).toBe(0);
    expect(r.mensaje).toBe("No hay gastos este mes");
  });
});
