// @vitest-environment jsdom
import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const router = { push: vi.fn(), refresh: vi.fn() };
const auth = { signOut: vi.fn() };
const getUser = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/supabase/navegador", () => ({ crearClienteNavegador: () => ({ auth }) }));
vi.mock("@/lib/supabase/servidor", () => ({ crearClienteServidor: async () => ({ auth: { getUser } }) }));
vi.mock("@/components/Aplicacion", () => ({ Aplicacion: () => <p>App de gastos</p> }));

import Inicio from "@/app/page";

beforeEach(() => {
  router.push.mockReset();
  router.refresh.mockReset();
  auth.signOut.mockReset();
  getUser.mockResolvedValue({ data: { user: { email: "ana@ejemplo.com" } }, error: null });
});
afterEach(cleanup);

describe("inicio (T10)", () => {
  it("muestra 'Hola, ana@ejemplo.com', el botón 'Cerrar sesión' y la app de gastos (R3.1)", async () => {
    render(await Inicio());
    expect(screen.getByText("Hola, ana@ejemplo.com")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cerrar sesión" })).toBeInTheDocument();
    expect(screen.getByText("App de gastos")).toBeInTheDocument();
  });

  it("al pulsar 'Cerrar sesión' llama a signOut y navega a /login (R3.2)", async () => {
    auth.signOut.mockResolvedValue({ error: null });
    render(await Inicio());
    await userEvent.setup().click(screen.getByRole("button", { name: "Cerrar sesión" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/login"));
    expect(auth.signOut).toHaveBeenCalledTimes(1);
    expect(router.refresh).toHaveBeenCalled();
  });
});
