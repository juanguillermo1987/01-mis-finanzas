import { describe, it, expect, vi } from "vitest";
import { crearCuenta, iniciarSesion, cerrarSesion, type ClienteAuth } from "@/core/auth/servicio-auth";

type Falso = { [K in keyof ClienteAuth]: ReturnType<typeof vi.fn> };
const aceptado = { data: { user: { identities: [{}] } }, error: null };

function cliente(over: Partial<Falso> = {}): Falso & ClienteAuth {
  return {
    signUp: vi.fn(async () => aceptado),
    signInWithPassword: vi.fn(async () => aceptado),
    signOut: vi.fn(async () => ({ error: null })),
    ...over,
  } as Falso & ClienteAuth;
}

describe("servicio-auth (T4)", () => {
  it("crearCuenta envía el correo recortado y en minúsculas y devuelve ok (R1.1)", async () => {
    const c = cliente();
    expect(await crearCuenta(c, "  Ana@Ejemplo.com ", "claveDeEjemplo1")).toEqual({ ok: true });
    expect(c.signUp).toHaveBeenCalledWith({ email: "ana@ejemplo.com", password: "claveDeEjemplo1" });
  });

  it("crearCuenta: error 'ya existe' y usuario sin identidades dan el mensaje de correo en uso (R1.2)", async () => {
    const yaExiste = cliente({ signUp: vi.fn(async () => ({ data: { user: null }, error: { code: "user_already_exists", message: "x" } })) });
    const sinIdentidades = cliente({ signUp: vi.fn(async () => ({ data: { user: { identities: [] } }, error: null })) });
    for (const c of [yaExiste, sinIdentidades]) {
      expect(await crearCuenta(c, "ana@ejemplo.com", "claveDeEjemplo1")).toEqual({
        ok: false,
        general: "Ese correo ya tiene una cuenta. Inicia sesión.",
      });
    }
  });

  it("crearCuenta: contraseña débil según el servicio se muestra junto al campo contraseña", async () => {
    const c = cliente({ signUp: vi.fn(async () => ({ data: { user: null }, error: { code: "weak_password", message: "x" } })) });
    expect(await crearCuenta(c, "ana@ejemplo.com", "claveDeEjemplo1")).toEqual({
      ok: false,
      campos: { contrasena: "La contraseña debe tener al menos 8 caracteres." },
    });
  });

  it("iniciarSesion con credenciales aceptadas devuelve ok (R2.1)", async () => {
    const c = cliente();
    expect(await iniciarSesion(c, "ana@ejemplo.com", "claveDeEjemplo1")).toEqual({ ok: true });
    expect(c.signInWithPassword).toHaveBeenCalledWith({ email: "ana@ejemplo.com", password: "claveDeEjemplo1" });
  });

  it("iniciarSesion: correo inexistente y clave mala dan el mismo mensaje (R2.2)", async () => {
    const mismo = { ok: false, general: "Correo o contraseña incorrectos." };
    const error = { code: "invalid_credentials", message: "Invalid login credentials" };
    const a = cliente({ signInWithPassword: vi.fn(async () => ({ data: { user: null }, error })) });
    const b = cliente({ signInWithPassword: vi.fn(async () => ({ data: { user: null }, error: { message: "Invalid login credentials" } })) });
    expect(await iniciarSesion(a, "nadie@ejemplo.com", "claveDeEjemplo1")).toEqual(mismo);
    expect(await iniciarSesion(b, "ana@ejemplo.com", "mala")).toEqual(mismo);
  });

  it("cerrarSesion llama a signOut (R3.2)", async () => {
    const c = cliente();
    expect(await cerrarSesion(c)).toEqual({ ok: true });
    expect(c.signOut).toHaveBeenCalledTimes(1);
  });

  it("si el cliente lanza una excepción, ninguna función lanza y devuelve ok: false", async () => {
    const boom = async () => { throw new TypeError("Failed to fetch"); };
    const c = cliente({ signUp: vi.fn(boom), signInWithPassword: vi.fn(boom), signOut: vi.fn(boom) });
    const conexion = { ok: false, general: "No se pudo conectar. Inténtalo de nuevo." };
    expect(await crearCuenta(c, "ana@ejemplo.com", "claveDeEjemplo1")).toEqual(conexion);
    expect(await iniciarSesion(c, "ana@ejemplo.com", "claveDeEjemplo1")).toEqual(conexion);
    expect(await cerrarSesion(c)).toEqual(conexion);
  });
});
