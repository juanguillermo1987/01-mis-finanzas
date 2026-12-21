export type Modo = "registro" | "login";
export type ErroresCampos = { email?: string; password?: string };

const FORMATO_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Valida correo y contraseña. Longitud mínima y formato solo se exigen en registro. No lanza. */
export function validateCredentials(email: string, password: string, modo: Modo): ErroresCampos {
  const errores: ErroresCampos = {};
  const correo = email.trim();

  if (!correo) errores.email = "Escribe tu correo.";
  else if (modo === "registro" && !FORMATO_CORREO.test(correo)) errores.email = "Escribe un correo válido.";

  if (!password) errores.password = "Escribe tu contraseña.";
  else if (modo === "registro" && password.length < 8) errores.password = "La contraseña debe tener al menos 8 caracteres.";

  return errores;
}
