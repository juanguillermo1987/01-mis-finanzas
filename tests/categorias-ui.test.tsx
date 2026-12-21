// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Categorias } from "@/components/Categorias";
import { FormularioGasto } from "@/components/FormularioGasto";
import { Aplicacion } from "@/components/Aplicacion";
import { MemoryStorage } from "@/core/storage/file-storage";
import { apiLocal } from "@/lib/api-local";
import { entorno } from "./helpers";

afterEach(cleanup);
const nombresEnLista = () => within(screen.getByRole("list", { name: "Lista de categorías" })).getAllByRole("listitem").map((l) => l.textContent!.replace("Borrar", "").trim());

describe("T11 pantalla de categorías", () => {
  it("R3.1 primera apertura: exactamente las 6 iniciales", async () => {
    render(<Categorias api={apiLocal(new MemoryStorage(), () => "2026-12-10")} />);
    await screen.findByText("Comida");
    expect(nombresEnLista()).toEqual(["Comida", "Transporte", "Hogar", "Salud", "Ocio", "Otros"]);
  });

  it("R3.2 'Mascotas' en la lista, en el formulario y tras recargar", async () => {
    const storage = new MemoryStorage();
    const api = apiLocal(storage, () => "2026-12-10");
    render(<Categorias api={api} />);
    const user = userEvent.setup();
    await screen.findByText("Comida");
    await user.type(screen.getByLabelText("Nueva categoría"), "Mascotas");
    await user.click(screen.getByRole("button", { name: "Crear" }));
    await waitFor(() => expect(nombresEnLista()).toContain("Mascotas"));
    cleanup();
    // "recargar la app": componentes nuevos sobre los mismos datos guardados
    const api2 = apiLocal(new MemoryStorage(storage.load()), () => "2026-12-10");
    render(<FormularioGasto api={api2} />);
    expect(await screen.findByRole("option", { name: "Mascotas" })).toBeInTheDocument();
    cleanup();
    render(<Categorias api={api2} />);
    await screen.findByText("Mascotas");
  });

  it("R3.3 vacío y repetido muestran el mensaje y no cambian la lista", async () => {
    render(<Categorias api={entorno().api} />);
    const user = userEvent.setup();
    await screen.findByText("Comida");
    await user.click(screen.getByRole("button", { name: "Crear" }));
    expect(await screen.findByText("Ese nombre no es válido o ya existe")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Nueva categoría"), "comida");
    await user.click(screen.getByRole("button", { name: "Crear" }));
    expect(screen.getByText("Ese nombre no es válido o ya existe")).toBeInTheDocument();
    expect(nombresEnLista()).toHaveLength(6);
  });

  it("R3.4 borrar Comida con gasto se impide; una sin gastos se quita", async () => {
    const e = entorno();
    e.sembrar([["g1", 25000, "Comida", "2026-12-10", "debito"]]);
    render(<Categorias api={e.api} />);
    const user = userEvent.setup();
    await screen.findByText("Comida");
    await user.click(screen.getByRole("button", { name: "Borrar Comida" }));
    expect(await screen.findByText("Primero reasigna o borra sus gastos")).toBeInTheDocument();
    expect(nombresEnLista()).toContain("Comida");
    await user.click(screen.getByRole("button", { name: "Borrar Ocio" }));
    await waitFor(() => expect(nombresEnLista()).not.toContain("Ocio"));
  });
});
