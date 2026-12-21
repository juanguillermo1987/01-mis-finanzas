export type Modo = "registro" | "login";
export type ErroresCampos = { correo?: string; contrasena?: string };

const FORMATO_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Revisa correo y contraseña antes de llamar al servicio. No lanza.
 * En "login" solo exige que no estén vacíos; en "registro" exige además
 * formato de correo y 8 o más caracteres (R1.3, R1.4, R2.3).
 */
export function validarCredenciales(correo: string, contrasena: string, modo: Modo): ErroresCampos {
  const errores: ErroresCampos = {};
  const limpio = correo.trim();

  if (!limpio) errores.correo = "Escribe tu correo.";
  else if (modo === "registro" && !FORMATO_CORREO.test(limpio)) errores.correo = "Escribe un correo válido.";

  if (!contrasena) errores.contrasena = "Escribe tu contraseña.";
  else if (modo === "registro" && contrasena.length < 8) errores.contrasena = "La contraseña debe tener al menos 8 caracteres.";

  return errores;
}
