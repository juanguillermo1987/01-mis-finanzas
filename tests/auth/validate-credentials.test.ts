import { describe, it, expect } from "vitest";
import { validateCredentials } from "@/lib/auth/validate-credentials";

describe("validateCredentials (T3)", () => {
  it("registro: contraseña de 7 caracteres -> error de longitud (R1.3)", () => {
    expect(validateCredentials("ana@ejemplo.com", "1234567", "registro")).toEqual({
      password: "La contraseña debe tener al menos 8 caracteres.",
    });
  });

  it("registro: vacíos y formato, cada error solo en su campo (R1.4)", () => {
    expect(validateCredentials("", "clave-ejemplo-123", "registro")).toEqual({ email: "Escribe tu correo." });
    expect(validateCredentials("ana@ejemplo.com", "", "registro")).toEqual({ password: "Escribe tu contraseña." });
    expect(validateCredentials("ana@", "clave-ejemplo-123", "registro")).toEqual({ email: "Escribe un correo válido." });
  });

  it("login: vacíos dan el mismo mensaje, solo en el campo vacío (R2.3)", () => {
    expect(validateCredentials("", "clave", "login")).toEqual({ email: "Escribe tu correo." });
    expect(validateCredentials("ana@ejemplo.com", "", "login")).toEqual({ password: "Escribe tu contraseña." });
    expect(validateCredentials("", "", "login")).toEqual({ email: "Escribe tu correo.", password: "Escribe tu contraseña." });
  });

  it("login: ni la longitud mínima ni el formato se exigen", () => {
    expect(validateCredentials("ana@", "1234567", "login")).toEqual({});
  });

  it("datos válidos (también con espacios alrededor del correo) -> objeto vacío en ambos modos", () => {
    for (const modo of ["registro", "login"] as const) {
      expect(validateCredentials("ana@ejemplo.com", "clave-ejemplo-123", modo)).toEqual({});
      expect(validateCredentials("  ana@ejemplo.com  ", "clave-ejemplo-123", modo)).toEqual({});
    }
  });

  it("correo solo con espacios cuenta como vacío", () => {
    expect(validateCredentials("   ", "clave", "login")).toEqual({ email: "Escribe tu correo." });
  });
});
