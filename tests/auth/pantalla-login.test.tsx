// @vitest-environment jsdom
import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const router = { push: vi.fn(), refresh: vi.fn() };
const auth = { signInWithPassword: vi.fn(), signUp: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/supabase/client", () => ({ crearClienteNavegador: () => ({ auth }) }));

import LoginPage from "@/app/login/page";

beforeEach(() => {
  router.push.mockReset();
  router.refresh.mockReset();
  auth.signInWithPassword.mockReset();
});
afterEach(cleanup);

async function iniciar(correo: string, clave: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Correo electrónico"), correo);
  await user.type(screen.getByLabelText("Contraseña"), clave);
  await user.click(screen.getByRole("button", { name: "Iniciar sesión" }));
}

describe("pantalla /login conectada a Supabase (T9)", () => {
  it("credenciales válidas: signInWithPassword, navega a / y refresca (R2.1)", async () => {
    auth.signInWithPassword.mockResolvedValue({ data: { user: {} }, error: null });
    render(<LoginPage />);
    await iniciar("ana@ejemplo.com", "clave-ejemplo-123");
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
    expect(router.refresh).toHaveBeenCalled();
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: "ana@ejemplo.com", password: "clave-ejemplo-123" });
  });

  it("credenciales incorrectas: mensaje y no navega (R2.2)", async () => {
    auth.signInWithPassword.mockResolvedValue({ data: { user: null }, error: { code: "invalid_credentials", message: "Invalid login credentials", status: 400 } });
    render(<LoginPage />);
    await iniciar("ana@ejemplo.com", "mala");
    expect(await screen.findByText("Correo o contraseña incorrectos.")).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("fallo de red: mensaje de conexión y no navega (R5.1)", async () => {
    auth.signInWithPassword.mockRejectedValue(new TypeError("Failed to fetch"));
    render(<LoginPage />);
    await iniciar("ana@ejemplo.com", "clave-ejemplo-123");
    expect(await screen.findByText("No se pudo conectar. Inténtalo de nuevo.")).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("contraseña de 7 caracteres sí llama al servicio en login (R2.1)", async () => {
    auth.signInWithPassword.mockResolvedValue({ data: { user: {} }, error: null });
    render(<LoginPage />);
    await iniciar("ana@ejemplo.com", "1234567");
    await waitFor(() => expect(auth.signInWithPassword).toHaveBeenCalledTimes(1));
  });

  it("muestra los campos, el botón y el enlace a /registro", () => {
    render(<LoginPage />);
    expect(screen.getByLabelText("Correo electrónico")).toBeInTheDocument();
    expect(screen.getByLabelText("Contraseña")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Iniciar sesión" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "¿No tienes cuenta? Regístrate" })).toHaveAttribute("href", "/registro");
  });
});
