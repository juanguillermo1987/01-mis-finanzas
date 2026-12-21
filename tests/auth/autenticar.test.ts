import { describe, it, expect, vi } from "vitest";
import { autenticar, type ClienteAuth } from "@/lib/auth/autenticar";

function cliente(over: Partial<ClienteAuth> = {}): ClienteAuth & { signUp: ReturnType<typeof vi.fn>; signInWithPassword: ReturnType<typeof vi.fn> } {
  return {
    signUp: vi.fn(async () => ({ data: { user: { identities: [{}] } }, error: null })),
    signInWithPassword: vi.fn(async () => ({ data: { user: { identities: [{}] } }, error: null })),
    ...over,
  } as never;
}

describe("autenticar (login contra Supabase)", () => {
  it("login correcto llama a signInWithPassword con el correo sin espacios y devuelve ok (R2.1)", async () => {
    const c = cliente();
    const r = await autenticar(c, "login", "  ana@ejemplo.com ", "clave-ejemplo-123");
    expect(c.signInWithPassword).toHaveBeenCalledWith({ email: "ana@ejemplo.com", password: "clave-ejemplo-123" });
    expect(c.signUp).not.toHaveBeenCalled();
    expect(r).toEqual({ ok: true });
  });

  it("login con contraseña de 7 caracteres sí llama al servicio (sin mínimo en login)", async () => {
    const c = cliente();
    await autenticar(c, "login", "ana@ejemplo.com", "1234567");
    expect(c.signInWithPassword).toHaveBeenCalledTimes(1);
  });

  it("credenciales incorrectas -> mensaje del mapa (R2.2)", async () => {
    const c = cliente({ signInWithPassword: vi.fn(async () => ({ data: { user: null }, error: { code: "invalid_credentials", message: "Invalid login credentials", status: 400 } })) } as never);
    expect(await autenticar(c, "login", "ana@ejemplo.com", "x")).toEqual({ ok: false, general: "Correo o contraseña incorrectos." });
  });

  it("fallo de red (lanza) -> conexión (R5.1)", async () => {
    const c = cliente({ signInWithPassword: vi.fn(async () => { throw new TypeError("Failed to fetch"); }) } as never);
    expect(await autenticar(c, "login", "ana@ejemplo.com", "clave")).toEqual({ ok: false, general: "No se pudo conectar. Inténtalo de nuevo." });
  });

  it("campos vacíos no llaman al servicio y devuelven el error por campo (R2.3)", async () => {
    const c = cliente();
    const r = await autenticar(c, "login", "", "");
    expect(c.signInWithPassword).not.toHaveBeenCalled();
    expect(r).toEqual({ ok: false, campos: { email: "Escribe tu correo.", password: "Escribe tu contraseña." } });
  });

  it("registro: contraseña corta no llama al servicio (R1.3)", async () => {
    const c = cliente();
    const r = await autenticar(c, "registro", "ana@ejemplo.com", "1234567");
    expect(c.signUp).not.toHaveBeenCalled();
    expect(r).toEqual({ ok: false, campos: { password: "La contraseña debe tener al menos 8 caracteres." } });
  });

  it("registro: Supabase devuelve usuario sin identidades cuando el correo ya existe (R1.2)", async () => {
    const c = cliente({ signUp: vi.fn(async () => ({ data: { user: { identities: [] } }, error: null })) } as never);
    expect(await autenticar(c, "registro", "ana@ejemplo.com", "clave-ejemplo-123")).toEqual({
      ok: false,
      general: "Ese correo ya tiene una cuenta. Inicia sesión.",
    });
  });

  it("registro: contraseña débil rechazada por el servidor se muestra junto al campo", async () => {
    const c = cliente({ signUp: vi.fn(async () => ({ data: { user: null }, error: { code: "weak_password", message: "weak", status: 422 } })) } as never);
    expect(await autenticar(c, "registro", "ana@ejemplo.com", "clave-ejemplo-123")).toEqual({
      ok: false,
      campos: { password: "La contraseña debe tener al menos 8 caracteres." },
    });
  });
});
