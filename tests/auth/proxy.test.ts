import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const getUser = vi.fn();
vi.mock("@supabase/ssr", () => ({ createServerClient: () => ({ auth: { getUser } }) }));

import { proxy } from "@/proxy";

const pedir = (ruta: string) => proxy(new NextRequest(`http://localhost:3000${ruta}`));
const usuario = { data: { user: { email: "ana@ejemplo.com" } }, error: null };

beforeEach(() => {
  getUser.mockReset();
  process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:54421";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "clave-de-ejemplo";
});

describe("guardia proxy.ts (T6)", () => {
  it("sin usuario, pedir / redirige a /login (R4.1)", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: null });
    const r = await pedir("/");
    expect(r.status).toBe(307);
    expect(new URL(r.headers.get("location")!).pathname).toBe("/login");
  });

  it("con usuario, /login y /registro redirigen a / (R4.2)", async () => {
    getUser.mockResolvedValue(usuario);
    for (const ruta of ["/login", "/registro"]) {
      const r = await pedir(ruta);
      expect(r.status).toBe(307);
      expect(new URL(r.headers.get("location")!).pathname).toBe("/");
    }
  });

  it("con usuario, / pasa", async () => {
    getUser.mockResolvedValue(usuario);
    const r = await pedir("/");
    expect(r.status).toBe(200);
    expect(r.headers.get("location")).toBeNull();
  });

  it("si la consulta de usuario falla (sesión vencida, cookie inválida o servicio caído), es 'sin sesión' (R4.4)", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: { code: "bad_jwt" } });
    expect(new URL((await pedir("/")).headers.get("location")!).pathname).toBe("/login");
    getUser.mockResolvedValue(undefined);
    expect(new URL((await pedir("/")).headers.get("location")!).pathname).toBe("/login");
    getUser.mockRejectedValue(new TypeError("fetch failed"));
    expect(new URL((await pedir("/")).headers.get("location")!).pathname).toBe("/login");
  });

  it("toda respuesta, redirigida o no, lleva Cache-Control: no-store (R3.3)", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: null });
    expect((await pedir("/")).headers.get("cache-control")).toBe("no-store");
    expect((await pedir("/login")).headers.get("cache-control")).toBe("no-store");
    getUser.mockResolvedValue(usuario);
    expect((await pedir("/")).headers.get("cache-control")).toBe("no-store");
    expect((await pedir("/login")).headers.get("cache-control")).toBe("no-store");
  });
});
