"use client";
import { useMemo, useState } from "react";
import type { Api } from "@/lib/api";
import { apiHttp } from "@/lib/api-http";
import { FormularioGasto } from "./FormularioGasto";
import { ListaGastos } from "./ListaGastos";
import { Categorias } from "./Categorias";
import { ResumenMes } from "./ResumenMes";

/** Una sola página: resumen, registro, lista y categorías; cualquier cambio refresca todo sin recargar. */
export function Aplicacion({ api }: { api?: Api }) {
  const servicio = useMemo(() => api ?? apiHttp(), [api]);
  const [version, setVersion] = useState(0);
  const cambio = () => setVersion((v) => v + 1);
  return (
    <main className="app">
      <h1>Mis finanzas</h1>
      <ResumenMes api={servicio} version={version} />
      <h2 className="seccion-titulo">Gastos</h2>
      <ListaGastos api={servicio} version={version} onCambio={cambio} />
      <section id="registrar" className="panel">
        <h2 className="seccion-titulo">Registrar gasto</h2>
        <FormularioGasto api={servicio} version={version} onGuardado={cambio} />
      </section>
      <section className="panel">
        <h2 className="seccion-titulo">Categorías</h2>
        <Categorias api={servicio} onCambio={cambio} />
      </section>
      <a href="#registrar" className="fab" aria-label="Agregar gasto">+</a>
    </main>
  );
}
