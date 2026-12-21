import { MemoryStorage } from "@/core/storage/file-storage";
import { apiLocal } from "@/lib/api-local";
import { listarCategorias, CATEGORIAS_INICIALES } from "@/core/categorias";
import { MEDIOS_PAGO, type Datos, type Gasto } from "@/core/types";

export function entorno(hoy = "2026-12-10") {
  const storage = new MemoryStorage();
  const api = apiLocal(storage, () => hoy);
  const cats = listarCategorias(storage);
  const id = (n: string) => cats.find((c) => c.nombre === n)!.id;
  const sembrar = (gs: Array<[string, number, string, string, Gasto["medio_pago"]]>) => {
    const d = storage.load();
    d.gastos = gs.map(([gid, monto, cat, fecha, medio]) => ({
      id: gid, monto, fecha, categoria_id: id(cat), medio_pago: medio,
    }));
    storage.save(d);
  };
  return { storage, api, id, sembrar };
}

export function datosDeEjemplo(n: number): Datos {
  const categorias = CATEGORIAS_INICIALES.map((nombre, i) => ({ id: "c" + i, nombre }));
  const gastos = Array.from({ length: n }, (_, i) => ({
    id: "g" + i,
    monto: 1000 + ((i * 7919) % 90000),
    fecha: `2026-${String((i % 12) + 1).padStart(2, "0")}-${String((i % 28) + 1).padStart(2, "0")}`,
    categoria_id: "c" + (i % categorias.length),
    medio_pago: MEDIOS_PAGO[i % 3],
  }));
  return { categorias, gastos, categorias_sembradas: true };
}
