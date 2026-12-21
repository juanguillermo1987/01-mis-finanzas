// @vitest-environment jsdom
import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const router = { push: vi.fn(), refresh: vi.fn() };
const auth = { signUp: vi.fn(), signInWithPassword: vi.fn(), signOut: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/supabase/navegador", () => ({ crearClienteNavegador: () => ({ auth }) }));

import RegistroPage from "@/app/registro/page";
import LoginPage from "@/app/login/page";

const aceptado = { data: { user: { identities: [{}] } }, error: null };
const rechazo = (code: string, message: string) => ({ data: { user: null }, error: { code, message } });

beforeEach(() => {
  router.push.mockReset();
  router.refresh.mockReset();
  Object.values(auth).forEach((f) => f.mockReset());
});
afterEach(cleanup);

async function enviar(boton: string, correo: string, contrasena: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Correo electrónico"), correo);
  await user.type(screen.getByLabelText("Contraseña"), contrasena);
  await user.click(screen.getByRole("button", { name: boton }));
}

describe("pantalla /registro (T8)", () => {
  it("cuenta aceptada: navega a / y refresca (R1.1)", async () => {
    auth.signUp.mockResolvedValue(aceptado);
    render(<RegistroPage />);
    await enviar("Crear cuenta", "ana@ejemplo.com", "claveDeEjemplo1");
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
    expect(router.refresh).toHaveBeenCalled();
    expect(auth.signUp).toHaveBeenCalledWith({ email: "ana@ejemplo.com", password: "claveDeEjemplo1" });
  });

  it("correo en uso: muestra el mensaje, conserva el correo y no navega (R1.2)", async () => {
    auth.signUp.mockResolvedValue(rechazo("user_already_exists", "User already registered"));
    render(<RegistroPage />);
    await enviar("Crear cuenta", "ana@ejemplo.com", "claveDeEjemplo1");
    expect(await screen.findByText("Ese correo ya tiene una cuenta. Inicia sesión.")).toBeInTheDocument();
    expect(screen.getByLabelText("Correo electrónico")).toHaveValue("ana@ejemplo.com");
    expect(router.push).not.toHaveBeenCalled();
  });

  it("servicio caído: 'No se pudo conectar' y no navega (R5.1)", async () => {
    auth.signUp.mockRejectedValue(new TypeError("Failed to fetch"));
    render(<RegistroPage />);
    await enviar("Crear cuenta", "ana@ejemplo.com", "claveDeEjemplo1");
    expect(await screen.findByText("No se pudo conectar. Inténtalo de nuevo.")).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("título, botón y enlace de la pantalla", () => {
    render(<RegistroPage />);
    expect(screen.getByRole("heading", { name: "Crear cuenta" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Crear cuenta" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "¿Ya tienes cuenta? Inicia sesión" })).toBeInTheDocument();
  });
});

describe("pantalla /login (T9)", () => {
  it("credenciales aceptadas: navega a / y refresca (R2.1)", async () => {
    auth.signInWithPassword.mockResolvedValue(aceptado);
    render(<LoginPage />);
    await enviar("Iniciar sesión", "ana@ejemplo.com", "claveDeEjemplo1");
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
    expect(router.refresh).toHaveBeenCalled();
  });

  it("correo inexistente y clave mala dan el mismo mensaje y no navegan (R2.2)", async () => {
    auth.signInWithPassword.mockResolvedValue(rechazo("invalid_credentials", "Invalid login credentials"));
    render(<LoginPage />);
    await enviar("Iniciar sesión", "nadie@ejemplo.com", "claveDeEjemplo1");
    expect(await screen.findByText("Correo o contraseña incorrectos.")).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
    cleanup();
    auth.signInWithPassword.mockResolvedValue(rechazo("invalid_credentials", "Invalid login credentials"));
    render(<LoginPage />);
    await enviar("Iniciar sesión", "ana@ejemplo.com", "mala");
    expect(await screen.findByText("Correo o contraseña incorrectos.")).toBeInTheDocument();
  });

  it("fallo de red: 'No se pudo conectar' y no navega (R5.1)", async () => {
    auth.signInWithPassword.mockRejectedValue(new TypeError("Failed to fetch"));
    render(<LoginPage />);
    await enviar("Iniciar sesión", "ana@ejemplo.com", "claveDeEjemplo1");
    expect(await screen.findByText("No se pudo conectar. Inténtalo de nuevo.")).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("login no exige largo mínimo: 'abc' sí llama al servicio", async () => {
    auth.signInWithPassword.mockResolvedValue(rechazo("invalid_credentials", "x"));
    render(<LoginPage />);
    await enviar("Iniciar sesión", "ana@ejemplo.com", "abc");
    await waitFor(() => expect(auth.signInWithPassword).toHaveBeenCalledTimes(1));
  });

  it("título, botón y enlace de la pantalla", () => {
    render(<LoginPage />);
    expect(screen.getByRole("heading", { name: "Iniciar sesión" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Iniciar sesión" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "¿No tienes cuenta? Regístrate" })).toBeInTheDocument();
  });
});
