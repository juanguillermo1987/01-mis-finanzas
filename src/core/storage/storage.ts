import type { Datos } from "../types";

/** Almacenamiento síncrono. save lanza StorageError si falla. */
export interface Storage {
  load(): Datos;
  save(datos: Datos): void;
}
