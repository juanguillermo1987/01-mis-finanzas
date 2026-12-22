import type { MedioPago } from "./types";
import type { Storage } from "./storage/storage";

export const MSG_MES_VACIO = "No hay gastos este mes";

export interface Resumen {
  mes: string; // AAAA-MM
  total: number;
  porCategoria: Record<string, number>;
  porMedio: Partial<Record<MedioPago, number>>;
  mensaje?: string;
}

export const mesDe = (fecha: string) => fecha.slice(0, 7);

/** Se calcula siempre desde los gastos guardados (R4.5, R4.6). Mes por defecto: el de `hoy`. */
export function resumenDelMes(storage: Storage, hoy: string, mesPedido?: string | null): Resumen {
  const mes = mesPedido || mesDe(hoy);
  const datos = storage.load();
  const nombre = new Map(datos.categorias.map((c) => [c.id, c.nombre]));
  const r: Resumen = { mes, total: 0, porCategoria: {}, porMedio: {} };
  for (const g of datos.gastos) {
    if (!g.fecha.startsWith(mes + "-")) continue;
    const cat = nombre.get(g.categoria_id) ?? "Sin categoría";
    r.total += g.monto;
    r.porCategoria[cat] = (r.porCategoria[cat] ?? 0) + g.monto;
    r.porMedio[g.medio_pago] = (r.porMedio[g.medio_pago] ?? 0) + g.monto;
  }
  if (r.total === 0) r.mensaje = MSG_MES_VACIO;
  return r;
}
