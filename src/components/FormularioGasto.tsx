"use client";
import { useEffect, useState } from "react";
import type { Api } from "@/lib/api";
import type { Categoria, Gasto } from "@/core/types";
import type { Campo, Confirmaciones, EntradaGasto, ErrorCampo } from "@/core/gastos";
import { MSG_DUPLICADO, MSG_FALLO_GUARDADO, MSG_FECHA_FUTURA } from "@/core/gastos";

interface Props {
  api: Api;
  /** Si se pasa, el formulario edita ese gasto en vez de crear uno. */
  gasto?: Gasto;
  onGuardado?: (g: Gasto) => void;
  onCancelar?: () => void;
  /** Cambia cuando se crean/borran categorías, para recargar las opciones. */
  version?: number;
}

type Aviso = "fecha_futura" | "duplicado" | null;

export function FormularioGasto({ api, gasto, onGuardado, onCancelar, version }: Props) {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [monto, setMonto] = useState(gasto ? String(gasto.monto) : "");
  const [fecha, setFecha] = useState(gasto?.fecha ?? "");
  const [categoriaId, setCategoriaId] = useState(gasto?.categoria_id ?? "");
  const [medio, setMedio] = useState<string>(gasto?.medio_pago ?? "");
  const [errores, setErrores] = useState<Partial<Record<Campo, string>>>({});
  const [aviso, setAviso] = useState<Aviso>(null);
  const [confirmaciones, setConfirmaciones] = useState<Confirmaciones>({});
  const [fallo, setFallo] = useState<string | null>(null);

  useEffect(() => {
    api.categorias().then(setCategorias);
  }, [api, version]);

  useEffect(() => {
    if (!gasto) api.hoy().then((h) => setFecha((f) => f || h));
  }, [api, gasto]);

  const mostrarErrores = (lista: ErrorCampo[]) =>
    setErrores(Object.fromEntries(lista.map((e) => [e.campo, e.mensaje])));

  async function enviar(conf: Confirmaciones) {
    setFallo(null);
    setErrores({});
    const entrada: EntradaGasto = { monto, fecha, categoria_id: categoriaId, medio_pago: medio };
    if (gasto) {
      const r = await api.editarGasto(gasto.id, entrada);
      if (r.ok) return onGuardado?.(r.valor);
      if (r.error.tipo === "validacion") return mostrarErrores(r.error.errores);
      return setFallo(r.error.mensaje || MSG_FALLO_GUARDADO);
    }
    const r = await api.guardarGasto(entrada, conf);
    if (r.ok) {
      setMonto("");
      setCategoriaId("");
      setMedio("");
      setAviso(null);
      setConfirmaciones({});
      return onGuardado?.(r.valor);
    }
    const e = r.error;
    if (e.tipo === "validacion") return mostrarErrores(e.errores);
    if (e.tipo === "fecha_futura_sin_confirmar") return setAviso("fecha_futura");
    if (e.tipo === "duplicado_sin_confirmar") return setAviso("duplicado");
    setAviso(null);
    setFallo(e.mensaje || MSG_FALLO_GUARDADO);
  }

  async function confirmarAviso() {
    const conf = { ...confirmaciones, ...(aviso === "fecha_futura" ? { fechaFutura: true } : { duplicado: true }) };
    setConfirmaciones(conf);
    setAviso(null);
    await enviar(conf);
  }

  const cambio = (fn: () => void) => {
    fn();
    setAviso(null);
    setConfirmaciones({});
  };

  return (
    <form
      aria-label={gasto ? "Editar gasto" : "Registrar gasto"}
      onSubmit={(e) => {
        e.preventDefault();
        void enviar(confirmaciones);
      }}
    >
      <div>
        <label>
          Monto
          <input inputMode="numeric" value={monto} onChange={(e) => cambio(() => setMonto(e.target.value))} />
        </label>
        {errores.monto && <p role="alert">{errores.monto}</p>}
      </div>
      <div>
        <label>
          Fecha
          <input type="date" value={fecha} onChange={(e) => cambio(() => setFecha(e.target.value))} />
        </label>
        {errores.fecha && <p role="alert">{errores.fecha}</p>}
      </div>
      <div>
        <label>
          Categoría
          <select value={categoriaId} onChange={(e) => cambio(() => setCategoriaId(e.target.value))}>
            <option value="">Elige…</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </label>
        {errores.categoria && <p role="alert">{errores.categoria}</p>}
      </div>
      <div>
        <label>
          Medio de pago
          <select value={medio} onChange={(e) => cambio(() => setMedio(e.target.value))}>
            <option value="">Elige…</option>
            <option value="efectivo">Efectivo</option>
            <option value="debito">Débito</option>
            <option value="credito">Crédito</option>
          </select>
        </label>
        {errores.medio_pago && <p role="alert">{errores.medio_pago}</p>}
      </div>
      {aviso && (
        <div role="alertdialog" aria-label="Confirmación">
          <p>{aviso === "fecha_futura" ? MSG_FECHA_FUTURA : MSG_DUPLICADO}</p>
          <button type="button" onClick={confirmarAviso}>
            Confirmar
          </button>
          <button type="button" onClick={() => { setAviso(null); setConfirmaciones({}); }}>
            Cancelar
          </button>
        </div>
      )}
      {fallo && <p role="alert">{fallo}</p>}
      <button type="submit">Guardar</button>
      {onCancelar && (
        <button type="button" onClick={onCancelar}>
          Cancelar edición
        </button>
      )}
    </form>
  );
}
