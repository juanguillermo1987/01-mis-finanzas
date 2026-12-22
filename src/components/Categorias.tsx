"use client";
import { useEffect, useState } from "react";
import type { Api } from "@/lib/api";
import type { Categoria } from "@/core/types";

export function Categorias({ api, onCambio }: { api: Api; onCambio?: () => void }) {
  const [cats, setCats] = useState<Categoria[]>([]);
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState<string | null>(null);

  const cargar = () => api.categorias().then(setCats);
  useEffect(() => {
    void cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api]);

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    const r = await api.crearCategoria(nombre);
    if (!r.ok) return setError(r.error.mensaje);
    setError(null);
    setNombre("");
    await cargar();
    onCambio?.();
  }

  async function borrar(id: string) {
    const r = await api.eliminarCategoria(id);
    if (!r.ok) return setError(r.error.mensaje);
    setError(null);
    await cargar();
    onCambio?.();
  }

  return (
    <section aria-label="Categorías">
      <ul aria-label="Lista de categorías">
        {cats.map((c) => (
          <li key={c.id}>
            {c.nombre} <button aria-label={`Borrar ${c.nombre}`} onClick={() => borrar(c.id)}>Borrar</button>
          </li>
        ))}
      </ul>
      <form onSubmit={crear} aria-label="Crear categoría">
        <label>
          Nueva categoría
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </label>
        <button type="submit">Crear</button>
      </form>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
