import { describe, it, expect } from "vitest";
import { traducirError } from "@/core/auth/traducir-error";

const CONEXION = { tipo: "conexion", mensaje: "No se pudo conectar. Inténtalo de nuevo." };

describe("traducirError (T3)", () => {
  it("user_already_exists -> correo en uso (R1.2)", () => {
    expect(traducirError({ code: "user_already_exists", message: "User already registered" })).toEqual({
      tipo: "correo_en_uso",
      mensaje: "Ese correo ya tiene una cuenta. Inicia sesión.",
    });
  });

  it("invalid_credentials -> credenciales (R2.2)", () => {
    expect(traducirError({ code: "invalid_credentials", message: "Invalid login credentials" })).toEqual({
      tipo: "credenciales",
      mensaje: "Correo o contraseña incorrectos.",
    });
  });

  it("weak_password -> contraseña corta (R1.3)", () => {
    expect(traducirError({ code: "weak_password", message: "Password should be at least 8 characters" })).toEqual({
      tipo: "contrasena_corta",
      mensaje: "La contraseña debe tener al menos 8 caracteres.",
    });
  });

  it("red, undefined, texto en inglés desconocido y límite de peticiones -> conexión (R5.1)", () => {
    expect(traducirError(new TypeError("Failed to fetch"))).toEqual(CONEXION);
    expect(traducirError(undefined)).toEqual(CONEXION);
    expect(traducirError({ message: "Something exploded" })).toEqual(CONEXION);
    expect(traducirError({ code: "over_request_rate_limit", message: "Too many requests" })).toEqual(CONEXION);
    expect(traducirError("texto suelto")).toEqual(CONEXION);
  });

  it("ningún mensaje devuelto contiene texto en inglés (NF2)", () => {
    const entradas: unknown[] = [
      { code: "user_already_exists", message: "User already registered" },
      { code: "invalid_credentials", message: "Invalid login credentials" },
      { code: "weak_password", message: "Password should be at least 8 characters" },
      { code: "over_request_rate_limit", message: "Too many requests" },
      new TypeError("Failed to fetch"),
      undefined,
    ];
    for (const e of entradas) {
      expect(traducirError(e).mensaje).not.toMatch(/already|Invalid|Password|Too many|Failed|fetch|exploded/i);
    }
  });
});
