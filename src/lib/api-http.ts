import type { Api } from "./api";

/** Api del navegador: llama a /api/rpc en el mismo equipo (no sale a internet). */
export function apiHttp(): Api {
  const llamar = async (metodo: string, args: unknown[]) => {
    const r = await fetch("/api/rpc", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ metodo, args }),
    });
    return r.json();
  };
  const nombres = [
    "hoy", "categorias", "crearCategoria", "eliminarCategoria", "guardarGasto",
    "listarGastos", "editarGasto", "eliminarGasto", "resumen",
  ] as const;
  return Object.fromEntries(nombres.map((n) => [n, (...a: unknown[]) => llamar(n, a)])) as unknown as Api;
}
