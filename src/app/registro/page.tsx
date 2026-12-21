"use client";

import { useRouter } from "next/navigation";
import { FormularioAuth } from "@/components/FormularioAuth";
import { crearCuenta } from "@/core/auth/servicio-auth";
import { crearClienteNavegador } from "@/lib/supabase/navegador";

export default function RegistroPage() {
  const router = useRouter();
  return (
    <FormularioAuth
      modo="registro"
      alEnviar={async (correo, contrasena) => {
        const r = await crearCuenta(crearClienteNavegador().auth, correo, contrasena);
        if (r.ok) {
          router.push("/");
          router.refresh();
        }
        return r;
      }}
    />
  );
}
