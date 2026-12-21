export type ErrorAuth =
  | { tipo: "correo_en_uso"; mensaje: string }
  | { tipo: "credenciales"; mensaje: string }
  | { tipo: "contrasena_corta"; mensaje: string }
  | { tipo: "conexion"; mensaje: string };

export const MSG_CONEXION = "No se pudo conectar. Inténtalo de nuevo.";
export const MSG_CORREO_EN_USO = "Ese correo ya tiene una cuenta. Inicia sesión.";
export const MSG_CREDENCIALES = "Correo o contraseña incorrectos.";
export const MSG_CONTRASENA_CORTA = "La contraseña debe tener al menos 8 caracteres.";

/** Traduce un error de Supabase (o un fallo de red) a un mensaje en español. Lo desconocido es `conexion`. */
export function mapAuthError(error: unknown): ErrorAuth {
  const e = (typeof error === "object" && error !== null ? error : {}) as { code?: string; message?: string };
  const codigo = e.code;
  const texto = e.message ?? "";

  if (codigo === "user_already_exists" || codigo === "email_exists" || /already registered/i.test(texto)) {
    return { tipo: "correo_en_uso", mensaje: MSG_CORREO_EN_USO };
  }
  if (codigo === "invalid_credentials" || /invalid login credentials/i.test(texto)) {
    return { tipo: "credenciales", mensaje: MSG_CREDENCIALES };
  }
  if (codigo === "weak_password") {
    return { tipo: "contrasena_corta", mensaje: MSG_CONTRASENA_CORTA };
  }
  return { tipo: "conexion", mensaje: MSG_CONEXION };
}
