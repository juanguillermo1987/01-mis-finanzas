import { createBrowserClient } from "@supabase/ssr";

// Cliente de Supabase para el navegador. URL y clave anónima salen de .env.local.
export function crearClienteNavegador() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
