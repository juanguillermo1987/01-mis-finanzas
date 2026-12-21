"use client";

import { useRouter } from "next/navigation";
import { FormularioAuth } from "@/components/FormularioAuth";
import { iniciarSesion } from "@/core/auth/servicio-auth";
import { crearClienteNavegador } from "@/lib/supabase/navegador";

export default function LoginPage() {
  const router = useRouter();
  return (
    <FormularioAuth
      modo="login"
      alEnviar={async (correo, contrasena) => {
        const r = await iniciarSesion(crearClienteNavegador().auth, correo, contrasena);
        if (r.ok) {
          router.push("/");
          router.refresh();
        }
        return r;
      }}
    />
  );
}
