import type { Categoria, Gasto, Resultado } from "@/core/types";
import type { EntradaGasto, Confirmaciones, ErrorGuardar } from "@/core/gastos";
import type { ErrorCategoria } from "@/core/categorias";
import type { ErrorEdicion, Listado } from "@/core/gastos-crud";
import type { Resumen } from "@/core/resumen";

/** Lo que las pantallas pueden pedir a las reglas (mismo contrato en pruebas y en la app). */
export interface Api {
  hoy(): Promise<string>;
  categorias(): Promise<Categoria[]>;
  crearCategoria(nombre: string): Promise<Resultado<Categoria, ErrorCategoria>>;
  eliminarCategoria(id: string): Promise<Resultado<true, ErrorCategoria>>;
  guardarGasto(entrada: EntradaGasto, confirmaciones?: Confirmaciones): Promise<Resultado<Gasto, ErrorGuardar>>;
  listarGastos(): Promise<Listado>;
  editarGasto(id: string, entrada: EntradaGasto): Promise<Resultado<Gasto, ErrorEdicion>>;
  eliminarGasto(id: string, confirmado: boolean): Promise<Resultado<{ eliminado: boolean }, ErrorEdicion>>;
  resumen(mes?: string): Promise<Resumen>;
}

export type MetodoApi = Exclude<keyof Api, never>;
