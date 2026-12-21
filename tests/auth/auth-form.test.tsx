// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthForm } from "@/components/AuthForm";

afterEach(cleanup);

async function escribir(user: ReturnType<typeof userEvent.setup>, email: string, password: string) {
  if (email) await user.type(screen.getByLabelText("Correo electrónico"), email);
  if (password) await user.type(screen.getByLabelText("Contraseña"), password);
}

describe("AuthForm (T7)", () => {
  it("login con campos vacíos: errores junto a cada campo y no llama a enviar (R2.3)", async () => {
    const enviar = vi.fn();
    render(<AuthForm modo="login" enviar={enviar} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Iniciar sesión" }));
    expect(await screen.findByText("Escribe tu correo.")).toBeInTheDocument();
    expect(screen.getByText("Escribe tu contraseña.")).toBeInTheDocument();
    expect(enviar).not.toHaveBeenCalled();
  });

  it("registro con correo 'ana@' muestra 'Escribe un correo válido.' y no llama a enviar (R1.4)", async () => {
    const enviar = vi.fn();
    render(<AuthForm modo="registro" enviar={enviar} />);
    const user = userEvent.setup();
    await escribir(user, "ana@", "clave-ejemplo-123");
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));
    expect(await screen.findByText("Escribe un correo válido.")).toBeInTheDocument();
    expect(enviar).not.toHaveBeenCalled();
  });

  it("error de conexión: conserva el correo y vacía la contraseña (R5.2)", async () => {
    const enviar = vi.fn(async () => ({ ok: false as const, general: "No se pudo conectar. Inténtalo de nuevo." }));
    render(<AuthForm modo="login" enviar={enviar} />);
    const user = userEvent.setup();
    await escribir(user, "ana@ejemplo.com", "clave-ejemplo-123");
    await user.click(screen.getByRole("button", { name: "Iniciar sesión" }));
    expect(await screen.findByText("No se pudo conectar. Inténtalo de nuevo.")).toBeInTheDocument();
    expect(enviar).toHaveBeenCalledWith("ana@ejemplo.com", "clave-ejemplo-123");
    expect(screen.getByLabelText("Correo electrónico")).toHaveValue("ana@ejemplo.com");
    expect(screen.getByLabelText("Contraseña")).toHaveValue("");
  });

  it("error por campo devuelto por el servicio se muestra junto a la contraseña", async () => {
    const enviar = vi.fn(async () => ({ ok: false as const, campos: { password: "La contraseña debe tener al menos 8 caracteres." } }));
    render(<AuthForm modo="registro" enviar={enviar} />);
    const user = userEvent.setup();
    await escribir(user, "ana@ejemplo.com", "clave-ejemplo-123");
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));
    expect(await screen.findByText("La contraseña debe tener al menos 8 caracteres.")).toBeInTheDocument();
  });

  it("contraseña oculta, formulario POST y el envío no recarga la página (NF1)", async () => {
    render(<AuthForm modo="login" enviar={vi.fn()} />);
    const campo = screen.getByLabelText("Contraseña");
    expect(campo).toHaveAttribute("type", "password");
    const form = campo.closest("form")!;
    expect(form).toHaveAttribute("method", "post");
    let evento: Event | undefined;
    form.addEventListener("submit", (e) => { evento = e; });
    await userEvent.setup().click(screen.getByRole("button", { name: "Iniciar sesión" }));
    // React previene el envío nativo en la raíz, después de este escucha: se lee al terminar el evento
    expect(evento?.defaultPrevented).toBe(true);
  });

  it("el ojo muestra y oculta la contraseña", async () => {
    render(<AuthForm modo="login" enviar={vi.fn()} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Mostrar contraseña" }));
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute("type", "text");
    await user.click(screen.getByRole("button", { name: "Ocultar contraseña" }));
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute("type", "password");
  });

  it("textos en español por modo y enlace al otro modo (NF2)", () => {
    render(<AuthForm modo="login" enviar={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Iniciar sesión" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "¿No tienes cuenta? Regístrate" })).toHaveAttribute("href", "/registro");
    cleanup();
    render(<AuthForm modo="registro" enviar={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Crear cuenta" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "¿Ya tienes cuenta? Inicia sesión" })).toHaveAttribute("href", "/login");
  });
});

describe("AuthForm: envío correcto", () => {
  it("llama a enviar con el correo sin espacios y no muestra errores", async () => {
    const enviar = vi.fn(async () => ({ ok: true as const }));
    render(<AuthForm modo="login" enviar={enviar} />);
    const user = userEvent.setup();
    await escribir(user, "  ana@ejemplo.com ", "clave-ejemplo-123");
    await user.click(screen.getByRole("button", { name: "Iniciar sesión" }));
    await waitFor(() => expect(enviar).toHaveBeenCalledWith("ana@ejemplo.com", "clave-ejemplo-123"));
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
