export type ErrorTraducido = {
  tipo: "correo_en_uso" | "credenciales" | "contrasena_corta" | "conexion";
  mensaje: string;
};

export const MSG_CONEXION = "No se pudo conectar. Inténtalo de nuevo.";

/** Convierte lo que entregue Supabase o la red en un mensaje en español. Lo desconocido es "conexion". */
export function traducirError(error: unknown): ErrorTraducido {
  const e = (typeof error === "object" && error !== null ? error : {}) as { code?: unknown; message?: unknown };
  const codigo = typeof e.code === "string" ? e.code : "";
  const texto = typeof e.message === "string" ? e.message : "";

  if (codigo === "user_already_exists" || codigo === "email_exists") {
    return { tipo: "correo_en_uso", mensaje: "Ese correo ya tiene una cuenta. Inicia sesión." };
  }
  if (codigo === "invalid_credentials" || /invalid login credentials/i.test(texto)) {
    return { tipo: "credenciales", mensaje: "Correo o contraseña incorrectos." };
  }
  if (codigo === "weak_password") {
    return { tipo: "contrasena_corta", mensaje: "La contraseña debe tener al menos 8 caracteres." };
  }
  return { tipo: "conexion", mensaje: MSG_CONEXION };
}
