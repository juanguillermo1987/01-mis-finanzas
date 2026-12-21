// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, within, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Aplicacion } from "@/components/Aplicacion";
import { entorno, datosDeEjemplo } from "./helpers";
import { ResumenMes } from "@/components/ResumenMes";

afterEach(cleanup);
const total = () => screen.getByTestId("total").textContent;

describe("T12 pantalla de resumen", () => {
  it("R4.1 y R4.2 diciembre 2026, total 105000, por categoría y medio", async () => {
    const e = entorno();
    e.sembrar([
      ["a", 25000, "Comida", "2026-12-10", "debito"],
      ["b", 80000, "Hogar", "2026-12-05", "credito"],
    ]);
    render(<Aplicacion api={e.api} />);
    await waitFor(() => expect(total()).toBe("105000"));
    expect(screen.getByRole("heading", { name: "diciembre 2026" })).toBeInTheDocument();
    const cat = screen.getByRole("list", { name: "Por categoría" });
    expect(cat.textContent).toContain("Comida: 25000");
    expect(cat.textContent).toContain("Hogar: 80000");
    const medio = screen.getByRole("list", { name: "Por medio de pago" });
    expect(medio.textContent).toContain("Débito: 25000");
    expect(medio.textContent).toContain("Crédito: 80000");
  });

  it("R4.3 y R4.4 cambiar de mes; mes vacío", async () => {
    const e = entorno();
    e.sembrar([
      ["a", 25000, "Comida", "2026-12-10", "debito"],
      ["b", 12000, "Ocio", "2026-11-20", "efectivo"],
    ]);
    render(<Aplicacion api={e.api} />);
    await waitFor(() => expect(total()).toBe("25000"));
    fireEvent.change(screen.getByLabelText("Mes"), { target: { value: "2026-11" } });
    await waitFor(() => expect(total()).toBe("12000"));
    expect(screen.getByRole("list", { name: "Por categoría" }).textContent).toBe("Ocio: 12000");
    fireEvent.change(screen.getByLabelText("Mes"), { target: { value: "2026-01" } });
    await waitFor(() => expect(total()).toBe("0"));
    expect(screen.getByText("No hay gastos este mes")).toBeInTheDocument();
  });

  it("R4.5 agregar, editar y eliminar actualiza el total sin recargar", async () => {
    const e = entorno();
    e.sembrar([
      ["a", 25000, "Comida", "2026-12-10", "debito"],
      ["b", 80000, "Hogar", "2026-12-05", "credito"],
    ]);
    render(<Aplicacion api={e.api} />);
    const user = userEvent.setup();
    await waitFor(() => expect(total()).toBe("105000"));
    const form = screen.getByRole("form", { name: "Registrar gasto" });
    await within(form).findByRole("option", { name: "Ocio" });
    await user.type(within(form).getByLabelText("Monto"), "5000");
    await user.selectOptions(within(form).getByLabelText("Categoría"), "Ocio");
    await user.selectOptions(within(form).getByLabelText("Medio de pago"), "efectivo");
    await user.click(within(form).getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(total()).toBe("110000"));

    const idNuevo = e.storage.load().gastos.find((g) => g.categoria_id === e.id("Ocio"))!.id;
    const fila = async () => screen.findByRole("listitem", { name: `Gasto ${idNuevo}` });
    await user.click(within(await fila()).getByRole("button", { name: "Editar" }));
    const monto = within(await fila()).getByLabelText("Monto");
    await user.clear(monto);
    await user.type(monto, "7000");
    await user.click(within(await fila()).getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(total()).toBe("112000"));

    await user.click(within(await fila()).getByRole("button", { name: "Eliminar" }));
    await user.click(within(await fila()).getByRole("button", { name: "Confirmar eliminación" }));
    await waitFor(() => expect(total()).toBe("105000"));
  }, 20000);

  it("NF2 con 5.000 gastos el resumen se muestra en menos de 2 s", async () => {
    const e = entorno();
    e.storage.save(datosDeEjemplo(5000));
    const t0 = performance.now();
    render(<ResumenMes api={e.api} />);
    await waitFor(() => expect(Number(total())).toBeGreaterThan(0), { timeout: 2000 });
    const ms = performance.now() - t0;
    console.log(`NF2 pantalla: resumen visible con 5000 gastos = ${ms.toFixed(0)} ms`);
    expect(ms).toBeLessThan(2000);
  });
});
