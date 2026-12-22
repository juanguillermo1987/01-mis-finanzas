import { describe, it, expect } from "vitest";
import { decidirRuta } from "@/core/auth/decidir-ruta";

describe("decidirRuta (T5)", () => {
  it("sin sesión, las rutas protegidas redirigen a /login (R4.1)", () => {
    for (const ruta of ["/", "/gastos", "/cualquier-cosa", "/api/rpc"]) {
      expect(decidirRuta(false, ruta)).toEqual({ redirigir: "/login" });
    }
  });

  it("con sesión, /login y /registro redirigen a / (R4.2)", () => {
    expect(decidirRuta(true, "/login")).toEqual({ redirigir: "/" });
    expect(decidirRuta(true, "/registro")).toEqual({ redirigir: "/" });
  });

  it("sin sesión pasan /login y /registro; con sesión pasa /", () => {
    expect(decidirRuta(false, "/login")).toBe("pasar");
    expect(decidirRuta(false, "/registro")).toBe("pasar");
    expect(decidirRuta(true, "/")).toBe("pasar");
    expect(decidirRuta(true, "/api/rpc")).toBe("pasar");
  });
});
