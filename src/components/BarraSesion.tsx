"use client";

import { useRouter } from "next/navigation";
import { cerrarSesion } from "@/core/auth/servicio-auth";
import { crearClienteNavegador } from "@/lib/supabase/navegador";

/** Muestra con qué correo se entró y el botón para cerrar sesión (R3.1, R3.2). */
export function BarraSesion({ correo }: { correo: string }) {
  const router = useRouter();
  async function salir() {
    await cerrarSesion(crearClienteNavegador().auth);
    router.push("/login");
    router.refresh();
  }
  return (
    <div className="sesion-barra">
      <span className="sesion-hola">Hola, {correo}</span>
      <button type="button" className="sesion-boton" onClick={salir}>
        Cerrar sesión
      </button>
    </div>
  );
}
