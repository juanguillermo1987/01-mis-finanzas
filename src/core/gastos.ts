import { randomUUID } from "node:crypto";
import { fallo, ok, MEDIOS_PAGO, StorageError, type Categoria, type Gasto, type MedioPago, type Resultado } from "./types";
import type { Storage } from "./storage/storage";

export interface EntradaGasto {
  monto?: number | string | null;
  fecha?: string | null;
  categoria_id?: string | null;
  medio_pago?: string | null;
}

export type Campo = "monto" | "fecha" | "categoria" | "medio_pago";
export interface ErrorCampo {
  campo: Campo;
  mensaje: string;
}

export const MSG_MONTO = "Ingresa un monto mayor que cero";
export const MSG_CATEGORIA = "Falta elegir la categoría";
export const MSG_MEDIO = "Falta elegir el medio de pago";
export const MSG_FECHA = "Ingresa una fecha válida";
export const MSG_FECHA_FUTURA = "La fecha es futura. ¿Guardar igual?";
export const MSG_DUPLICADO = "Ya hay un gasto igual. ¿Guardar de todos modos?";
export const MSG_FALLO_GUARDADO = "No se pudo guardar. Intenta de nuevo";

export interface GastoValido {
  monto: number;
  fecha: string;
  categoria_id: string;
  medio_pago: MedioPago;
}

const FECHA_RE = /^\d{4}-\d{2}-\d{2}$/;
function fechaValida(f: string): boolean {
  if (!FECHA_RE.test(f)) return false;
  const d = new Date(f + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === f;
}

/** Valida monto, categoría, medio de pago y fecha (R1.4, R1.5). Devuelve un error por campo. */
export function validarGasto(
  entrada: EntradaGasto,
  categorias: Categoria[],
): Resultado<GastoValido, ErrorCampo[]> {
  const errores: ErrorCampo[] = [];

  const crudo = entrada.monto;
  const monto = typeof crudo === "string" ? (crudo.trim() === "" ? NaN : Number(crudo)) : crudo;
  if (monto == null || typeof monto !== "number" || !Number.isInteger(monto) || monto <= 0)
    errores.push({ campo: "monto", mensaje: MSG_MONTO });

  if (!entrada.categoria_id || !categorias.some((c) => c.id === entrada.categoria_id))
    errores.push({ campo: "categoria", mensaje: MSG_CATEGORIA });

  if (!entrada.medio_pago || !MEDIOS_PAGO.includes(entrada.medio_pago as MedioPago))
    errores.push({ campo: "medio_pago", mensaje: MSG_MEDIO });

  if (!entrada.fecha || !fechaValida(entrada.fecha)) errores.push({ campo: "fecha", mensaje: MSG_FECHA });

  if (errores.length) return fallo(errores);
  return ok({
    monto: monto as number,
    fecha: entrada.fecha as string,
    categoria_id: entrada.categoria_id as string,
    medio_pago: entrada.medio_pago as MedioPago,
  });
}

export type Aviso = "fecha_futura" | "duplicado";

export function esDuplicado(g: GastoValido, existentes: Gasto[], ignorarId?: string): boolean {
  return existentes.some(
    (e) =>
      e.id !== ignorarId &&
      e.monto === g.monto &&
      e.fecha === g.fecha &&
      e.categoria_id === g.categoria_id &&
      e.medio_pago === g.medio_pago,
  );
}

export interface Confirmaciones {
  fechaFutura?: boolean;
  duplicado?: boolean;
}

export type Decision =
  | { estado: "listo" }
  | { estado: "requiere_confirmacion"; avisos: Aviso[] };

/** Decide si un gasto ya válido se puede guardar o necesita confirmación (R1.6, R1.7). No guarda. */
export function evaluarGasto(
  g: GastoValido,
  existentes: Gasto[],
  hoy: string,
  confirmaciones: Confirmaciones = {},
): Decision {
  const avisos: Aviso[] = [];
  if (g.fecha > hoy && !confirmaciones.fechaFutura) avisos.push("fecha_futura");
  if (esDuplicado(g, existentes) && !confirmaciones.duplicado) avisos.push("duplicado");
  return avisos.length ? { estado: "requiere_confirmacion", avisos } : { estado: "listo" };
}

export type ErrorGuardar =
  | { tipo: "validacion"; errores: ErrorCampo[] }
  | { tipo: "fecha_futura_sin_confirmar"; mensaje: string }
  | { tipo: "duplicado_sin_confirmar"; mensaje: string }
  | { tipo: "almacenamiento"; mensaje: string };

/** Guarda un gasto exigiendo las confirmaciones (R1.1, R1.3, R1.6, R1.7, R5.2). */
export function guardarGasto(
  storage: Storage,
  entrada: EntradaGasto,
  opciones: { hoy: string; confirmaciones?: Confirmaciones },
): Resultado<Gasto, ErrorGuardar> {
  try {
    const datos = storage.load();
    const v = validarGasto(entrada, datos.categorias);
    if (!v.ok) return fallo({ tipo: "validacion", errores: v.error });
    const d = evaluarGasto(v.valor, datos.gastos, opciones.hoy, opciones.confirmaciones);
    if (d.estado === "requiere_confirmacion") {
      if (d.avisos.includes("fecha_futura"))
        return fallo({ tipo: "fecha_futura_sin_confirmar", mensaje: MSG_FECHA_FUTURA });
      return fallo({ tipo: "duplicado_sin_confirmar", mensaje: MSG_DUPLICADO });
    }
    const gasto: Gasto = { id: randomUUID(), ...v.valor };
    datos.gastos.push(gasto);
    storage.save(datos);
    return ok(gasto);
  } catch (e) {
    if (e instanceof StorageError) return fallo({ tipo: "almacenamiento", mensaje: MSG_FALLO_GUARDADO });
    throw e;
  }
}
