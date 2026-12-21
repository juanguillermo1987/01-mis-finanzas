"use client";

import { useRouter } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { autenticar } from "@/lib/auth/autenticar";
import type { Modo } from "@/lib/auth/validate-credentials";
import { crearClienteNavegador } from "@/lib/supabase/client";

/** Conecta el formulario con Supabase: al autenticar va a `/` y refresca la ruta. */
export function PantallaAuth({ modo }: { modo: Modo }) {
  const router = useRouter();
  return (
    <AuthForm
      modo={modo}
      enviar={async (email, password) => {
        const r = await autenticar(crearClienteNavegador().auth, modo, email, password);
        if (r.ok) {
          router.push("/");
          router.refresh();
        }
        return r;
      }}
    />
  );
}
