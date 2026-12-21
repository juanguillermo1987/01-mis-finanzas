import { fallo, ok, StorageError, type Gasto, type Resultado } from "./types";
import type { Storage } from "./storage/storage";
import { MSG_FALLO_GUARDADO, validarGasto, type EntradaGasto, type ErrorCampo } from "./gastos";

export const MSG_LISTA_VACIA = "Registra tu primer gasto";

export interface GastoListado extends Gasto {
  categoria: string;
}

export interface Listado {
  gastos: GastoListado[];
  mensaje?: string;
}

/** Del más reciente al más antiguo (R2.1); lista vacía con mensaje (R2.4). Mes opcional AAAA-MM. */
export function listarGastos(storage: Storage, mes?: string): Listado {
  const datos = storage.load();
  const nombre = new Map(datos.categorias.map((c) => [c.id, c.nombre]));
  const gastos = datos.gastos
    .map((g, i) => ({ g, i }))
    .filter(({ g }) => !mes || g.fecha.startsWith(mes))
    .sort((a, b) => (a.g.fecha < b.g.fecha ? 1 : a.g.fecha > b.g.fecha ? -1 : b.i - a.i))
    .map(({ g }) => ({ ...g, categoria: nombre.get(g.categoria_id) ?? "" }));
  return gastos.length ? { gastos } : { gastos, mensaje: MSG_LISTA_VACIA };
}

export type ErrorEdicion =
  | { tipo: "validacion"; errores: ErrorCampo[] }
  | { tipo: "inexistente"; mensaje: string }
  | { tipo: "almacenamiento"; mensaje: string };

/** Editar reaplica R1.4 y R1.5 (R2.2). Si falla, el gasto guardado no cambia. */
export function editarGasto(storage: Storage, id: string, entrada: EntradaGasto): Resultado<Gasto, ErrorEdicion> {
  try {
    const datos = storage.load();
    const i = datos.gastos.findIndex((g) => g.id === id);
    if (i < 0) return fallo({ tipo: "inexistente", mensaje: "El gasto no existe" });
    const v = validarGasto(entrada, datos.categorias);
    if (!v.ok) return fallo({ tipo: "validacion", errores: v.error });
    const nuevo: Gasto = { id, ...v.valor };
    datos.gastos[i] = nuevo;
    storage.save(datos);
    return ok(nuevo);
  } catch (e) {
    if (e instanceof StorageError) return fallo({ tipo: "almacenamiento", mensaje: MSG_FALLO_GUARDADO });
    throw e;
  }
}

/** Sin confirmación no hace nada (R2.3). */
export function eliminarGasto(
  storage: Storage,
  id: string,
  confirmado: boolean,
): Resultado<{ eliminado: boolean }, ErrorEdicion> {
  try {
    const datos = storage.load();
    if (!datos.gastos.some((g) => g.id === id)) return fallo({ tipo: "inexistente", mensaje: "El gasto no existe" });
    if (!confirmado) return ok({ eliminado: false });
    datos.gastos = datos.gastos.filter((g) => g.id !== id);
    storage.save(datos);
    return ok({ eliminado: true });
  } catch (e) {
    if (e instanceof StorageError) return fallo({ tipo: "almacenamiento", mensaje: MSG_FALLO_GUARDADO });
    throw e;
  }
}
