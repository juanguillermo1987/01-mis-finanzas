export type MedioPago = "efectivo" | "debito" | "credito";
export const MEDIOS_PAGO: MedioPago[] = ["efectivo", "debito", "credito"];

export interface Categoria {
  id: string;
  nombre: string;
}

export interface Gasto {
  id: string;
  /** Pesos, número entero (sin decimales). */
  monto: number;
  /** AAAA-MM-DD */
  fecha: string;
  categoria_id: string;
  medio_pago: MedioPago;
}

export interface Datos {
  gastos: Gasto[];
  categorias: Categoria[];
  /** true cuando ya se crearon las categorías iniciales (primera apertura). */
  categorias_sembradas?: boolean;
}

export type Resultado<T, E> = { ok: true; valor: T } | { ok: false; error: E };
export const ok = <T>(valor: T): { ok: true; valor: T } => ({ ok: true, valor });
export const fallo = <E>(error: E): { ok: false; error: E } => ({ ok: false, error });

export class StorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StorageError";
  }
}
