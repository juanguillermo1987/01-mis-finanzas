// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FormularioGasto } from "@/components/FormularioGasto";
import { listarGastos } from "@/core/gastos-crud";
import { entorno } from "./helpers";

afterEach(cleanup);

async function llenar(user: ReturnType<typeof userEvent.setup>, monto: string, cat = "Comida", medio = "debito") {
  const m = screen.getByLabelText("Monto");
  await user.clear(m);
  if (monto) await user.type(m, monto);
  if (cat) await user.selectOptions(screen.getByLabelText("Categoría"), cat);
  if (medio) await user.selectOptions(screen.getByLabelText("Medio de pago"), medio);
}

describe("T9 formulario base", () => {
  it("R1.2 la fecha viene en hoy y se puede cambiar", async () => {
    const { api } = entorno();
    render(<FormularioGasto api={api} />);
    const f = (await screen.findByLabelText("Fecha")) as HTMLInputElement;
    await waitFor(() => expect(f.value).toBe("2026-12-10"));
    const user = userEvent.setup();
    await user.clear(f);
    await user.type(f, "2026-12-05");
    expect(f.value).toBe("2026-12-05");
  });

  it("R1.1 completar y confirmar guarda el gasto", async () => {
    const { api, storage } = entorno();
    render(<FormularioGasto api={api} />);
    const user = userEvent.setup();
    await screen.findByRole("option", { name: "Comida" });
    await llenar(user, "25000");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(listarGastos(storage).gastos).toHaveLength(1));
    expect(listarGastos(storage).gastos[0]).toMatchObject({ monto: 25000, categoria: "Comida", medio_pago: "debito", fecha: "2026-12-10" });
  });

  it.each([["", "vacío"], ["0", "cero"], ["-5", "negativo"]])("R1.4 monto %s (%s) muestra el error junto al campo", async (m) => {
    const { api, storage } = entorno();
    render(<FormularioGasto api={api} />);
    const user = userEvent.setup();
    await screen.findByRole("option", { name: "Comida" });
    await llenar(user, m);
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(await screen.findByText("Ingresa un monto mayor que cero")).toBeInTheDocument();
    expect(listarGastos(storage).gastos).toHaveLength(0);
  });

  it("R1.5 categoría o medio sin elegir nombra el campo", async () => {
    const { api } = entorno();
    render(<FormularioGasto api={api} />);
    const user = userEvent.setup();
    await screen.findByRole("option", { name: "Comida" });
    await llenar(user, "25000", "", "");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(await screen.findByText("Falta elegir la categoría")).toBeInTheDocument();
    expect(screen.getByText("Falta elegir el medio de pago")).toBeInTheDocument();
  });

  it("NF1 un gasto típico: máximo 4 interacciones (cambios de campo y envíos reales) sin contar escribir el monto", async () => {
    const { api, storage } = entorno();
    render(<FormularioGasto api={api} />);
    await screen.findByRole("option", { name: "Comida" });
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Monto"), "25000");
    let interacciones = 0;
    const contar = () => void interacciones++;
    document.addEventListener("change", contar);
    document.addEventListener("submit", contar);
    try {
      await user.selectOptions(screen.getByLabelText("Categoría"), "Comida");
      await user.selectOptions(screen.getByLabelText("Medio de pago"), "debito");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
    } finally {
      document.removeEventListener("change", contar);
      document.removeEventListener("submit", contar);
    }
    await waitFor(() => expect(listarGastos(storage).gastos).toHaveLength(1));
    expect(interacciones).toBeGreaterThan(0);
    expect(interacciones).toBeLessThanOrEqual(4);
  });
});

describe("T13 avisos de fecha futura y duplicado", () => {
  it("R1.6 fecha futura: confirma guarda, cancela no; hoy no avisa", async () => {
    const { api, storage } = entorno();
    render(<FormularioGasto api={api} />);
    const user = userEvent.setup();
    await screen.findByRole("option", { name: "Comida" });
    const fecha = screen.getByLabelText("Fecha");
    await user.clear(fecha);
    await user.type(fecha, "2026-12-11");
    await llenar(user, "25000");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(await screen.findByText("La fecha es futura. ¿Guardar igual?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(listarGastos(storage).gastos).toHaveLength(0);
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    await user.click(await screen.findByRole("button", { name: "Confirmar" }));
    await waitFor(() => expect(listarGastos(storage).gastos).toHaveLength(1));
    // con fecha de hoy no aparece el aviso
    await user.clear(fecha);
    await user.type(fecha, "2026-12-10");
    await llenar(user, "25000");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(listarGastos(storage).gastos).toHaveLength(2));
    expect(screen.queryByText("La fecha es futura. ¿Guardar igual?")).toBeNull();
  });

  it("R1.7 duplicado: segundo intento avisa; confirmar → dos; cancelar → uno; 25001 no avisa", async () => {
    const { api, storage } = entorno();
    render(<FormularioGasto api={api} />);
    const user = userEvent.setup();
    await screen.findByRole("option", { name: "Comida" });
    const guardar = () => user.click(screen.getByRole("button", { name: "Guardar" }));
    await llenar(user, "25000");
    await guardar();
    await waitFor(() => expect(listarGastos(storage).gastos).toHaveLength(1));
    await llenar(user, "25000");
    await guardar();
    expect(await screen.findByText("Ya hay un gasto igual. ¿Guardar de todos modos?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(listarGastos(storage).gastos).toHaveLength(1);
    await guardar();
    await user.click(await screen.findByRole("button", { name: "Confirmar" }));
    await waitFor(() => expect(listarGastos(storage).gastos).toHaveLength(2));
    await llenar(user, "25001");
    await guardar();
    await waitFor(() => expect(listarGastos(storage).gastos).toHaveLength(3));
    expect(screen.queryByText("Ya hay un gasto igual. ¿Guardar de todos modos?")).toBeNull();
  });
});

describe("T14 fallo de guardado", () => {
  it("R5.2 muestra el aviso, conserva lo escrito y al reintentar guarda", async () => {
    const { api, storage } = entorno();
    render(<FormularioGasto api={api} />);
    const user = userEvent.setup();
    await screen.findByRole("option", { name: "Comida" });
    await llenar(user, "25000");
    storage.fallar = true;
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(await screen.findByText("No se pudo guardar. Intenta de nuevo")).toBeInTheDocument();
    storage.fallar = false;
    expect(listarGastos(storage).gastos).toHaveLength(0);
    expect((screen.getByLabelText("Monto") as HTMLInputElement).value).toBe("25000");
    expect((screen.getByLabelText("Categoría") as HTMLSelectElement).selectedOptions[0].textContent).toBe("Comida");
    expect((screen.getByLabelText("Medio de pago") as HTMLSelectElement).value).toBe("debito");
    expect((screen.getByLabelText("Fecha") as HTMLInputElement).value).toBe("2026-12-10");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(listarGastos(storage).gastos).toHaveLength(1));
  });
});
