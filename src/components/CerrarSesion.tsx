"use client";

import { useRouter } from "next/navigation";
import { crearClienteNavegador } from "@/lib/supabase-browser";

export function CerrarSesion() {
  const router = useRouter();
  async function salir() {
    await crearClienteNavegador().auth.signOut();
    router.push("/login");
    router.refresh();
  }
  return (
    <div className="sesion-barra">
      <button type="button" className="sesion-boton" onClick={salir}>
        Cerrar sesión
      </button>
    </div>
  );
}
