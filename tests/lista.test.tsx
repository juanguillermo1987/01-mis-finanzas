// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ListaGastos } from "@/components/ListaGastos";
import { listarGastos } from "@/core/gastos-crud";
import { entorno } from "./helpers";

afterEach(cleanup);
const tres = (e: ReturnType<typeof entorno>) =>
  e.sembrar([
    ["a", 1000, "Comida", "2026-12-01", "efectivo"],
    ["b", 25000, "Comida", "2026-12-10", "debito"],
    ["c", 3000, "Hogar", "2026-12-05", "credito"],
  ]);

describe("T10 lista de gastos", () => {
  it("R2.1 orden y campos de cada fila", async () => {
    const e = entorno();
    tres(e);
    render(<ListaGastos api={e.api} />);
    const filas = await screen.findAllByRole("listitem");
    expect(filas.map((f) => f.textContent)).toEqual([
      expect.stringContaining("2026-12-10"),
      expect.stringContaining("2026-12-05"),
      expect.stringContaining("2026-12-01"),
    ]);
    expect(filas[0].textContent).toMatch(/25000.*Comida.*Débito/);
  });

  it("R2.2 monto 0 muestra el error y no cambia la fila; 30000 la actualiza", async () => {
    const e = entorno();
    tres(e);
    const { rerender } = render(<ListaGastos api={e.api} version={0} onCambio={() => rerender(<ListaGastos api={e.api} version={1} />)} />);
    const user = userEvent.setup();
    const fila = (await screen.findAllByRole("listitem"))[0];
    expect(fila.textContent).toMatch(/25000/);
    await user.click(within(fila).getByRole("button", { name: "Editar" }));
    const monto = await within(fila).findByLabelText("Monto");
    await user.clear(monto);
    await user.type(monto, "0");
    await user.click(within(fila).getByRole("button", { name: "Guardar" }));
    expect(await within(fila).findByText("Ingresa un monto mayor que cero")).toBeInTheDocument();
    expect(e.storage.load().gastos.find((g) => g.id === "b")!.monto).toBe(25000);
    expect(screen.getAllByRole("listitem")[0].textContent).not.toMatch(/30000/);
    await user.clear(monto);
    await user.type(monto, "30000");
    await user.click(within(fila).getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(e.storage.load().gastos.find((g) => g.id === "b")!.monto).toBe(30000));
    // La fila visible muestra el monto nuevo y ya no el viejo
    await waitFor(() => expect(screen.getAllByRole("listitem")[0].textContent).toMatch(/30000/));
    expect(screen.getAllByRole("listitem")[0].textContent).not.toMatch(/25000/);
  });

  it("R2.2 sin categoría o sin medio muestra el campo y no cambia la fila", async () => {
    const e = entorno();
    tres(e);
    render(<ListaGastos api={e.api} />);
    const user = userEvent.setup();
    const fila = (await screen.findAllByRole("listitem"))[0];
    await user.click(within(fila).getByRole("button", { name: "Editar" }));
    await within(fila).findByRole("option", { name: "Comida" });
    await user.selectOptions(within(fila).getByLabelText("Categoría"), "");
    await user.selectOptions(within(fila).getByLabelText("Medio de pago"), "");
    await user.click(within(fila).getByRole("button", { name: "Guardar" }));
    expect(await within(fila).findByText("Falta elegir la categoría")).toBeInTheDocument();
    expect(within(fila).getByText("Falta elegir el medio de pago")).toBeInTheDocument();
    expect(e.storage.load().gastos.find((g) => g.id === "b")).toMatchObject({ medio_pago: "debito", monto: 25000 });
  });

  it("R2.3 eliminar pide confirmación: cancelar conserva, confirmar quita", async () => {
    const e = entorno();
    tres(e);
    const { rerender } = render(<ListaGastos api={e.api} version={0} onCambio={() => rerender(<ListaGastos api={e.api} version={1} />)} />);
    const user = userEvent.setup();
    let fila = (await screen.findAllByRole("listitem"))[0];
    await user.click(within(fila).getByRole("button", { name: "Eliminar" }));
    await user.click(within(fila).getByRole("button", { name: "Cancelar eliminación" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    fila = screen.getAllByRole("listitem")[0];
    await user.click(within(fila).getByRole("button", { name: "Eliminar" }));
    await user.click(within(fila).getByRole("button", { name: "Confirmar eliminación" }));
    await waitFor(() => expect(screen.getAllByRole("listitem")).toHaveLength(2));
    expect(listarGastos(e.storage).gastos.map((g) => g.id)).toEqual(["c", "a"]);
  });

  it("R2.4 sin gastos muestra 'Registra tu primer gasto'", async () => {
    render(<ListaGastos api={entorno().api} />);
    expect(await screen.findByText("Registra tu primer gasto")).toBeInTheDocument();
  });
});
