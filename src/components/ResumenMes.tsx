"use client";
import { useEffect, useState } from "react";
import type { Api } from "@/lib/api";
import type { Resumen } from "@/core/resumen";

const MEDIOS: Record<string, string> = { efectivo: "Efectivo", debito: "Débito", credito: "Crédito" };
const MESES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];

export function ResumenMes({ api, version = 0 }: { api: Api; version?: number }) {
  const [mes, setMes] = useState<string | undefined>(undefined);
  const [r, setR] = useState<Resumen | null>(null);

  useEffect(() => {
    api.resumen(mes).then(setR);
  }, [api, mes, version]);

  if (!r) return null;
  const [anio, m] = r.mes.split("-");
  const top = Object.entries(r.porCategoria).sort((a, b) => b[1] - a[1])[0];
  return (
    <section aria-label="Resumen del mes" className="resumen">
      <div className="resumen-cabecera">
        <h2>{MESES[Number(m) - 1]} {anio}</h2>
        <label className="selector-mes">
          Mes
          <input type="month" value={r.mes} onChange={(e) => e.target.value && setMes(e.target.value)} />
        </label>
      </div>
      <div className="tarjeta tarjeta-total">
        <p className="tarjeta-etiqueta">Gastado este mes</p>
        <p className="tarjeta-monto"><span className="solo-lector">Total: </span><span aria-hidden="true">$</span><strong data-testid="total">{r.total}</strong></p>
        {r.mensaje && <p className="tarjeta-aviso">{r.mensaje}</p>}
      </div>
      {top && (
        <div className="tarjeta tarjeta-top">
          <p className="tarjeta-etiqueta">Top categoría</p>
          <span className="insignia-oscura" aria-hidden="true">{top[0].charAt(0).toUpperCase()}</span>
          <p className="tarjeta-valor">{top[0]}</p>
          <p className="tarjeta-pie">{top[1]} este mes</p>
        </div>
      )}
      <h3>Por categoría</h3>
      <ul aria-label="Por categoría" className="desglose">
        {Object.entries(r.porCategoria).map(([k, v]) => (
          <li key={k}>{k}: {v}</li>
        ))}
      </ul>
      <h3>Por medio de pago</h3>
      <ul aria-label="Por medio de pago" className="desglose">
        {Object.entries(r.porMedio).map(([k, v]) => (
          <li key={k}>{MEDIOS[k]}: {v}</li>
        ))}
      </ul>
    </section>
  );
}
