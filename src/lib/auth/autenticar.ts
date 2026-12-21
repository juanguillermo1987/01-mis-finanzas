import { validateCredentials, type ErroresCampos, type Modo } from "./validate-credentials";
import { mapAuthError } from "./map-auth-error";

/** Parte del cliente de Supabase que usa el flujo (permite simularlo en pruebas). */
export type ClienteAuth = {
  signUp(p: { email: string; password: string }): Promise<{ data: { user: { identities?: unknown[] | null } | null }; error: unknown }>;
  signInWithPassword(p: { email: string; password: string }): Promise<{ data: { user: unknown }; error: unknown }>;
};

export type Resultado = { ok: true } | { ok: false; campos?: ErroresCampos; general?: string };

/** Valida y llama a Supabase; devuelve un resultado listo para mostrar. Nunca lanza. */
export async function autenticar(auth: ClienteAuth, modo: Modo, email: string, password: string): Promise<Resultado> {
  const campos = validateCredentials(email, password, modo);
  if (campos.email || campos.password) return { ok: false, campos };

  const correo = email.trim();
  try {
    if (modo === "login") {
      const { error } = await auth.signInWithPassword({ email: correo, password });
      return error ? fallo(error) : { ok: true };
    }
    const { data, error } = await auth.signUp({ email: correo, password });
    if (error) return fallo(error);
    // Supabase no da error si el correo ya existe: devuelve un usuario sin identidades.
    if (data.user?.identities?.length === 0) return fallo({ code: "user_already_exists" });
    return { ok: true };
  } catch (e) {
    return fallo(e);
  }
}

function fallo(error: unknown): Resultado {
  const m = mapAuthError(error);
  return m.tipo === "contrasena_corta" ? { ok: false, campos: { password: m.mensaje } } : { ok: false, general: m.mensaje };
}
