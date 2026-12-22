import type { Storage } from "@/core/storage/storage";
import { crearCategoria, eliminarCategoria, listarCategorias } from "@/core/categorias";
import { guardarGasto } from "@/core/gastos";
import { editarGasto, eliminarGasto, listarGastos } from "@/core/gastos-crud";
import { resumenDelMes } from "@/core/resumen";
import type { Api } from "./api";

/** Api que llama directo a las reglas. `hoy` es una función para poder fijar la fecha en pruebas. */
export function apiLocal(storage: Storage, hoy: () => string): Api {
  return {
    hoy: async () => hoy(),
    categorias: async () => listarCategorias(storage),
    crearCategoria: async (n) => crearCategoria(storage, n),
    eliminarCategoria: async (id) => eliminarCategoria(storage, id),
    guardarGasto: async (e, c) => guardarGasto(storage, e, { hoy: hoy(), confirmaciones: c }),
    listarGastos: async () => listarGastos(storage),
    editarGasto: async (id, e) => editarGasto(storage, id, e),
    eliminarGasto: async (id, ok) => eliminarGasto(storage, id, ok),
    resumen: async (mes) => resumenDelMes(storage, hoy(), mes),
  };
}

export function fechaDeHoy(): string {
  if (process.env.FINANZAS_HOY) return process.env.FINANZAS_HOY;
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
