import { fallo, ok, type Categoria, type Resultado } from "./types";
import type { Storage } from "./storage/storage";
import { randomUUID } from "node:crypto";

export const CATEGORIAS_INICIALES = ["Comida", "Transporte", "Hogar", "Salud", "Ocio", "Otros"];

export type ErrorCategoria =
  | { tipo: "nombre_vacio"; mensaje: string }
  | { tipo: "nombre_repetido"; mensaje: string }
  | { tipo: "con_gastos"; mensaje: string }
  | { tipo: "inexistente"; mensaje: string };

export const MSG_NOMBRE_INVALIDO = "Ese nombre no es válido o ya existe";
export const MSG_CON_GASTOS = "Primero reasigna o borra sus gastos";

/** Lista las categorías; en la primera apertura (almacenamiento vacío) crea las 6 iniciales. */
export function listarCategorias(storage: Storage): Categoria[] {
  const datos = storage.load();
  if (!datos.categorias_sembradas && datos.categorias.length === 0 && datos.gastos.length === 0) {
    datos.categorias_sembradas = true;
    datos.categorias = CATEGORIAS_INICIALES.map((nombre) => ({ id: randomUUID(), nombre }));
    storage.save(datos);
  }
  return datos.categorias;
}

export function crearCategoria(storage: Storage, nombre: string): Resultado<Categoria, ErrorCategoria> {
  const limpio = (nombre ?? "").trim();
  if (limpio === "") return fallo({ tipo: "nombre_vacio", mensaje: MSG_NOMBRE_INVALIDO });
  const categorias = listarCategorias(storage);
  if (categorias.some((c) => c.nombre.toLowerCase() === limpio.toLowerCase()))
    return fallo({ tipo: "nombre_repetido", mensaje: MSG_NOMBRE_INVALIDO });
  const nueva = { id: randomUUID(), nombre: limpio };
  const datos = storage.load();
  datos.categorias = [...categorias, nueva];
  storage.save(datos);
  return ok(nueva);
}

export function eliminarCategoria(storage: Storage, id: string): Resultado<true, ErrorCategoria> {
  listarCategorias(storage);
  const datos = storage.load();
  if (!datos.categorias.some((c) => c.id === id))
    return fallo({ tipo: "inexistente", mensaje: "La categoría no existe" });
  if (datos.gastos.some((g) => g.categoria_id === id))
    return fallo({ tipo: "con_gastos", mensaje: MSG_CON_GASTOS });
  datos.categorias = datos.categorias.filter((c) => c.id !== id);
  datos.categorias_sembradas = true;
  storage.save(datos);
  return ok(true);
}
