import { describe, it, expect } from "vitest";
import { validarCredenciales } from "@/core/auth/validar-credenciales";

describe("validarCredenciales (T2)", () => {
  it("registro: contraseña de 7 caracteres da el error de largo en contraseña (R1.3)", () => {
    expect(validarCredenciales("ana@ejemplo.com", "corta12", "registro")).toEqual({
      contrasena: "La contraseña debe tener al menos 8 caracteres.",
    });
  });

  it("registro: correo vacío, contraseña vacía y 'ana@' dan cada mensaje en su campo (R1.4)", () => {
    expect(validarCredenciales("", "claveDeEjemplo1", "registro")).toEqual({ correo: "Escribe tu correo." });
    expect(validarCredenciales("ana@ejemplo.com", "", "registro")).toEqual({ contrasena: "Escribe tu contraseña." });
    expect(validarCredenciales("ana@", "claveDeEjemplo1", "registro")).toEqual({ correo: "Escribe un correo válido." });
  });

  it("login: un campo vacío da el mensaje de ese campo (R2.3)", () => {
    expect(validarCredenciales("", "x", "login")).toEqual({ correo: "Escribe tu correo." });
    expect(validarCredenciales("ana@ejemplo.com", "", "login")).toEqual({ contrasena: "Escribe tu contraseña." });
  });

  it("login: 'ana@' y 'abc' no dan errores de formato ni de largo (R2.3)", () => {
    expect(validarCredenciales("ana@", "abc", "login")).toEqual({});
  });

  it("datos válidos no dan errores, también con espacios alrededor del correo", () => {
    expect(validarCredenciales("ana@ejemplo.com", "claveDeEjemplo1", "registro")).toEqual({});
    expect(validarCredenciales("  ana@ejemplo.com ", "claveDeEjemplo1", "login")).toEqual({});
  });

  it("un correo de solo espacios cuenta como vacío", () => {
    expect(validarCredenciales("   ", "claveDeEjemplo1", "login")).toEqual({ correo: "Escribe tu correo." });
  });
});
