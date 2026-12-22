"use client";
import { useEffect, useState } from "react";
import type { Api } from "@/lib/api";
import type { Listado } from "@/core/gastos-crud";
import { FormularioGasto } from "./FormularioGasto";

const MEDIOS: Record<string, string> = { efectivo: "Efectivo", debito: "Débito", credito: "Crédito" };

export function ListaGastos({ api, version = 0, onCambio }: { api: Api; version?: number; onCambio?: () => void }) {
  const [lista, setLista] = useState<Listado | null>(null);
  const [editando, setEditando] = useState<string | null>(null);
  const [borrando, setBorrando] = useState<string | null>(null);

  useEffect(() => {
    api.listarGastos().then(setLista);
  }, [api, version]);

  if (!lista) return null;
  if (lista.gastos.length === 0) return <p className="vacio">{lista.mensaje}</p>;

  return (
    <ul aria-label="Lista de gastos" className="lista">
      {lista.gastos.map((g) => (
        <li key={g.id} aria-label={`Gasto ${g.id}`} className={editando === g.id ? "fila fila-edicion" : "fila"}>
          {editando === g.id ? (
            <FormularioGasto
              api={api}
              gasto={g}
              onGuardado={() => {
                setEditando(null);
                onCambio?.();
              }}
              onCancelar={() => setEditando(null)}
            />
          ) : (
            <>
              <span className="fila-insignia" aria-hidden="true">{g.categoria.charAt(0).toUpperCase()}</span>
              <span className="fila-fecha">{g.fecha}</span> <span className="fila-monto">{g.monto}</span>{" "}
              <span className="fila-categoria">{g.categoria}</span> <span className="fila-medio">{MEDIOS[g.medio_pago]}</span>{" "}
              <span className="fila-acciones">
              <button className="btn-texto" onClick={() => setEditando(g.id)}>Editar</button>
              {borrando === g.id ? (
                <>
                  <span>¿Eliminar este gasto?</span>
                  <button
                    onClick={async () => {
                      await api.eliminarGasto(g.id, true);
                      setBorrando(null);
                      onCambio?.();
                    }}
                  >
                    Confirmar eliminación
                  </button>
                  <button onClick={() => setBorrando(null)}>Cancelar eliminación</button>
                </>
              ) : (
                <button className="btn-texto" onClick={() => setBorrando(g.id)}>Eliminar</button>
              )}
              </span>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
