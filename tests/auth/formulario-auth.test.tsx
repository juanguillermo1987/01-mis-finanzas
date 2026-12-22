// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FormularioAuth } from "@/components/FormularioAuth";

afterEach(cleanup);

async function escribir(user: ReturnType<typeof userEvent.setup>, correo: string, contrasena: string) {
  if (correo) await user.type(screen.getByLabelText("Correo electrónico"), correo);
  if (contrasena) await user.type(screen.getByLabelText("Contraseña"), contrasena);
}

describe("FormularioAuth (T7)", () => {
  it("registro: 'corta12' muestra el error de largo junto a la contraseña y no envía (R1.3)", async () => {
    const enviar = vi.fn();
    render(<FormularioAuth modo="registro" alEnviar={enviar} />);
    const user = userEvent.setup();
    await escribir(user, "ana@ejemplo.com", "corta12");
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));
    expect(await screen.findByText("La contraseña debe tener al menos 8 caracteres.")).toBeInTheDocument();
    expect(enviar).not.toHaveBeenCalled();
  });

  it("registro: correo vacío, contraseña vacía y 'ana@' muestran su mensaje junto al campo (R1.4)", async () => {
    const enviar = vi.fn();
    render(<FormularioAuth modo="registro" alEnviar={enviar} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));
    expect(await screen.findByText("Escribe tu correo.")).toBeInTheDocument();
    expect(screen.getByText("Escribe tu contraseña.")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Correo electrónico"), "ana@");
    await user.type(screen.getByLabelText("Contraseña"), "claveDeEjemplo1");
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));
    expect(await screen.findByText("Escribe un correo válido.")).toBeInTheDocument();
    expect(enviar).not.toHaveBeenCalled();
  });

  it("login: un campo vacío muestra el mensaje de ese campo y no envía (R2.3)", async () => {
    const enviar = vi.fn();
    render(<FormularioAuth modo="login" alEnviar={enviar} />);
    const user = userEvent.setup();
    await escribir(user, "ana@ejemplo.com", "");
    await user.click(screen.getByRole("button", { name: "Iniciar sesión" }));
    expect(await screen.findByText("Escribe tu contraseña.")).toBeInTheDocument();
    expect(screen.queryByText("Escribe tu correo.")).toBeNull();
    expect(enviar).not.toHaveBeenCalled();
  });

  it("si el envío falla, conserva el correo y vacía la contraseña (R5.2)", async () => {
    const enviar = vi.fn(async () => ({ ok: false as const, general: "No se pudo conectar. Inténtalo de nuevo." }));
    render(<FormularioAuth modo="login" alEnviar={enviar} />);
    const user = userEvent.setup();
    await escribir(user, "ana@ejemplo.com", "claveDeEjemplo1");
    await user.click(screen.getByRole("button", { name: "Iniciar sesión" }));
    expect(await screen.findByText("No se pudo conectar. Inténtalo de nuevo.")).toBeInTheDocument();
    expect(enviar).toHaveBeenCalledWith("ana@ejemplo.com", "claveDeEjemplo1");
    expect(screen.getByLabelText("Correo electrónico")).toHaveValue("ana@ejemplo.com");
    expect(screen.getByLabelText("Contraseña")).toHaveValue("");
  });

  it("un error por campo del servicio sale junto a la contraseña", async () => {
    const enviar = vi.fn(async () => ({ ok: false as const, campos: { contrasena: "La contraseña debe tener al menos 8 caracteres." } }));
    render(<FormularioAuth modo="registro" alEnviar={enviar} />);
    const user = userEvent.setup();
    await escribir(user, "ana@ejemplo.com", "claveDeEjemplo1");
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));
    expect(await screen.findByText("La contraseña debe tener al menos 8 caracteres.")).toBeInTheDocument();
  });

  it("contraseña oculta, formulario con método post y sin botón para mostrarla (NF1)", () => {
    render(<FormularioAuth modo="login" alEnviar={vi.fn()} />);
    const campo = screen.getByLabelText("Contraseña");
    expect(campo).toHaveAttribute("type", "password");
    expect(campo.closest("form")).toHaveAttribute("method", "post");
    expect(screen.queryByRole("button", { name: /mostrar contraseña/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /ocultar contraseña/i })).toBeNull();
  });

  it("textos y enlace de cada modo", () => {
    render(<FormularioAuth modo="login" alEnviar={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Iniciar sesión" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "¿No tienes cuenta? Regístrate" })).toHaveAttribute("href", "/registro");
    cleanup();
    render(<FormularioAuth modo="registro" alEnviar={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Crear cuenta" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "¿Ya tienes cuenta? Inicia sesión" })).toHaveAttribute("href", "/login");
  });
});
