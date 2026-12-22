import { traducirError } from "./traducir-error";
import type { ErroresCampos } from "./validar-credenciales";

/** La parte del cliente de Supabase que usa el servicio (así se puede simular en pruebas). */
export type ClienteAuth = {
  signUp(p: { email: string; password: string }): Promise<{ data: { user: { identities?: unknown[] | null } | null }; error: unknown }>;
  signInWithPassword(p: { email: string; password: string }): Promise<{ data: unknown; error: unknown }>;
  signOut(): Promise<{ error: unknown }>;
};

export type ResultadoAuth = { ok: true } | { ok: false; campos?: ErroresCampos; general?: string };

const normalizar = (correo: string) => correo.trim().toLowerCase();

/** Crea la cuenta (R1.1). Nunca lanza: devuelve el mensaje ya en español. */
export async function crearCuenta(cliente: ClienteAuth, correo: string, contrasena: string): Promise<ResultadoAuth> {
  try {
    const { data, error } = await cliente.signUp({ email: normalizar(correo), password: contrasena });
    if (error) return fallo(error);
    // Supabase a veces no da error si el correo ya existe: responde un usuario sin identidades (R1.2).
    if (data.user?.identities?.length === 0) return fallo({ code: "user_already_exists" });
    return { ok: true };
  } catch (e) {
    return fallo(e);
  }
}

/** Inicia sesión (R2.1). Nunca lanza. */
export async function iniciarSesion(cliente: ClienteAuth, correo: string, contrasena: string): Promise<ResultadoAuth> {
  try {
    const { error } = await cliente.signInWithPassword({ email: normalizar(correo), password: contrasena });
    return error ? fallo(error) : { ok: true };
  } catch (e) {
    return fallo(e);
  }
}

/** Cierra la sesión (R3.2). Nunca lanza. */
export async function cerrarSesion(cliente: ClienteAuth): Promise<ResultadoAuth> {
  try {
    const { error } = await cliente.signOut();
    return error ? fallo(error) : { ok: true };
  } catch (e) {
    return fallo(e);
  }
}

function fallo(error: unknown): ResultadoAuth {
  const t = traducirError(error);
  return t.tipo === "contrasena_corta" ? { ok: false, campos: { contrasena: t.mensaje } } : { ok: false, general: t.mensaje };
}
