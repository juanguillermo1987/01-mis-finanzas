import { describe, it, expect } from "vitest";
import { mapAuthError } from "@/lib/auth/map-auth-error";

const CONEXION = { tipo: "conexion", mensaje: "No se pudo conectar. Inténtalo de nuevo." };

describe("mapAuthError (T4)", () => {
  it("usuario ya registrado (R1.2)", () => {
    expect(mapAuthError({ code: "user_already_exists", message: "User already registered", status: 422 })).toEqual({
      tipo: "correo_en_uso",
      mensaje: "Ese correo ya tiene una cuenta. Inicia sesión.",
    });
  });

  it("credenciales inválidas: mismo objeto para correo inexistente y contraseña errónea (R2.2)", () => {
    const a = mapAuthError({ code: "invalid_credentials", message: "Invalid login credentials", status: 400 });
    const b = mapAuthError({ message: "Invalid login credentials", status: 400 });
    expect(a).toEqual({ tipo: "credenciales", mensaje: "Correo o contraseña incorrectos." });
    expect(b).toEqual(a);
  });

  it("contraseña débil rechazada por el servidor (R1.3)", () => {
    expect(mapAuthError({ code: "weak_password", message: "Password should be at least 8 characters", status: 422 })).toEqual({
      tipo: "contrasena_corta",
      mensaje: "La contraseña debe tener al menos 8 caracteres.",
    });
  });

  it("fallo de red y error desconocido -> conexión, sin culpar a los datos (R5.1)", () => {
    expect(mapAuthError(new TypeError("Failed to fetch"))).toEqual(CONEXION);
    expect(mapAuthError({ code: "unexpected_failure", message: "boom", status: 500 })).toEqual(CONEXION);
    expect(mapAuthError(undefined)).toEqual(CONEXION);
    expect(mapAuthError("algo raro")).toEqual(CONEXION);
  });

  it("ningún mensaje contiene el texto en inglés del error (NF2)", () => {
    const entradas = [
      { code: "user_already_exists", message: "User already registered" },
      { code: "invalid_credentials", message: "Invalid login credentials" },
      { code: "weak_password", message: "Password should be at least 8 characters" },
      new TypeError("Failed to fetch"),
    ];
    for (const e of entradas) {
      const { mensaje } = mapAuthError(e);
      expect(mensaje).not.toMatch(/already|Invalid|Password should|Failed to fetch/);
    }
  });
});
