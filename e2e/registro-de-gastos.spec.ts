import { test, expect, type Page } from "@playwright/test";

// Cuenta de ejemplo (nunca datos reales); cada caso crea la suya con correo unico.
// Los datos NO se aislan por cuenta: los casos comparten el archivo temporal de la corrida
// y corren en orden (1, 2, 3).
test.describe.configure({ mode: "serial" });
const clave = "PruebaE2E-2026!";
let contador = 0;

async function registrarCuenta(page: Page) {
  const correo = `e2e.${Date.now()}.${++contador}@example.com`;
  await page.goto("/registro");
  await page.getByRole("textbox", { name: "Correo electrónico" }).fill(correo);
  await page.getByRole("textbox", { name: "Contraseña" }).fill(clave);
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("form", { name: "Registrar gasto" })).toBeVisible();
}

async function registrarGasto(page: Page, monto: string, categoria: string, medio: string, fecha?: string) {
  await page.getByRole("textbox", { name: "Monto" }).fill(monto);
  if (fecha) await page.getByLabel("Fecha").fill(fecha);
  await page.getByRole("combobox", { name: "Categoría" }).selectOption({ label: categoria });
  await page.getByRole("combobox", { name: "Medio de pago" }).selectOption({ label: medio });
  await page.getByRole("button", { name: "Guardar" }).click();
}

test("Caso 1 - Happy path: registrar un gasto y verlo en la lista y en el resumen", async ({ page }) => {
  await registrarCuenta(page);

  const categorias = page.getByRole("list", { name: "Lista de categorías" });
  for (const c of ["Comida", "Transporte", "Hogar", "Salud", "Ocio", "Otros"]) {
    await expect(categorias).toContainText(c);
  }
  await expect(page.getByText("Registra tu primer gasto")).toBeVisible();

  const hoy = new Date().toLocaleDateString("en-CA");
  await expect(page.getByLabel("Fecha")).toHaveValue(hoy);

  // Fechas distintas (dia 1 del mes vs hoy) para que el orden este definido
  const antes = hoy.slice(0, 8) + "01";
  await registrarGasto(page, "25000", "Comida", "Débito", antes);
  await expect(page.getByRole("list", { name: "Lista de gastos" })).toBeVisible();
  await registrarGasto(page, "80000", "Hogar", "Crédito", hoy);

  const filas = page.getByRole("list", { name: "Lista de gastos" }).getByRole("listitem");
  await expect(filas).toHaveCount(2);
  const filaHogar = filas.filter({ hasText: "80000" });
  const filaComida = filas.filter({ hasText: "25000" });
  for (const t of ["Hogar", "Crédito", hoy]) await expect(filaHogar).toContainText(t);
  for (const t of ["Comida", "Débito", antes]) await expect(filaComida).toContainText(t);
  // El orden solo esta definido si las fechas difieren (si hoy es dia 1 coinciden: hueco de R2.1)
  if (antes !== hoy) {
    await expect(filas.nth(0)).toContainText("80000");
    await expect(filas.nth(1)).toContainText("25000");
  }
  await expect(page.getByText("Registra tu primer gasto")).toHaveCount(0);

  const resumen = page.getByRole("region", { name: "Resumen del mes" });
  await expect(resumen.getByTestId("total")).toHaveText("105000");
  await expect(resumen.getByRole("listitem").filter({ hasText: "Comida: 25000" })).toBeVisible();
  await expect(resumen.getByRole("listitem").filter({ hasText: "Hogar: 80000" })).toBeVisible();
  await expect(resumen.getByRole("listitem").filter({ hasText: "Débito: 25000" })).toBeVisible();
  await expect(resumen.getByRole("listitem").filter({ hasText: "Crédito: 80000" })).toBeVisible();

  // R2.2: editar el gasto de Comida a 30000 actualiza la fila y el resumen sin recargar
  // Se fija la fila por posicion: en modo edicion el monto pasa a ser un campo y deja de coincidir con "25000"
  const posicion = (await filas.allTextContents()).findIndex((t) => t.includes("25000"));
  const filaEnEdicion = filas.nth(posicion);
  await filaEnEdicion.getByRole("button", { name: "Editar" }).click();
  await filaEnEdicion.getByLabel("Monto").fill("30000");
  await filaEnEdicion.getByRole("button", { name: "Guardar" }).click();
  const filaEditada = filas.filter({ hasText: "30000" });
  await expect(filaEditada).toHaveCount(1);
  await expect(filaEditada).toContainText("Comida");
  await expect(filas.filter({ hasText: "25000" })).toHaveCount(0);
  await expect(resumen.getByTestId("total")).toHaveText("110000");
  await expect(resumen.getByRole("listitem").filter({ hasText: "Comida: 30000" })).toBeVisible();

  // R5.1: tras recargar la pagina siguen los gastos guardados
  await page.reload();
  await expect(filas).toHaveCount(2);
  await expect(filas.filter({ hasText: "30000" })).toContainText("Comida");
  await expect(filas.filter({ hasText: "80000" })).toContainText("Hogar");
  await expect(page.getByRole("region", { name: "Resumen del mes" }).getByTestId("total")).toHaveText("110000");
});

test("Caso 2 - Fallido: monto inválido y campos sin elegir", async ({ page }) => {
  await registrarCuenta(page);
  const filas = page.getByRole("list", { name: "Lista de gastos" }).getByRole("listitem");
  const total = page.getByRole("region", { name: "Resumen del mes" }).getByTestId("total");
  // Esperar a que la lista y el total se estabilicen antes de medir "antes"
  await page.waitForLoadState("networkidle");
  await expect(total).not.toBeEmpty();
  let previo = -1;
  await expect
    .poll(async () => {
      const actual = await filas.count();
      const estable = actual === previo;
      previo = actual;
      return estable;
    }, { intervals: [500], timeout: 10000 })
    .toBe(true);
  const filasAntes = await filas.count();
  const totalAntes = await total.textContent();
  const monto = page.getByRole("textbox", { name: "Monto" });
  const guardar = page.getByRole("button", { name: "Guardar" });
  const errorMonto = page.getByText("Ingresa un monto mayor que cero");

  // Monto vacio, categoria y medio sin elegir
  await guardar.click();
  await expect(errorMonto).toBeVisible();
  await expect(page.getByText("Falta elegir la categoría")).toBeVisible();
  await expect(page.getByText("Falta elegir el medio de pago")).toBeVisible();

  // Monto 0
  await monto.fill("0");
  await guardar.click();
  await expect(errorMonto).toBeVisible();

  // Monto -5
  await monto.fill("-5");
  await guardar.click();
  await expect(errorMonto).toBeVisible();

  // Monto valido, solo categoria
  await monto.fill("25000");
  await page.getByRole("combobox", { name: "Categoría" }).selectOption({ label: "Comida" });
  await guardar.click();
  await expect(page.getByText("Falta elegir el medio de pago")).toBeVisible();
  await expect(page.getByText("Falta elegir la categoría")).toHaveCount(0);

  // No se guardo nada
  await expect(filas).toHaveCount(filasAntes);
  await expect(total).toHaveText(totalAntes ?? "");
});

test("Caso 3 - Fallido: no se puede borrar una categoría con gastos ni crear una repetida", async ({ page }) => {
  await registrarCuenta(page);
  await registrarGasto(page, "25000", "Comida", "Débito");
  await expect(page.getByRole("list", { name: "Lista de gastos" })).toBeVisible();

  const categorias = page.getByRole("list", { name: "Lista de categorías" });

  // Borrar categoria con gastos
  await page.getByRole("button", { name: "Borrar Comida", exact: true }).click();
  await expect(page.getByText("Primero reasigna o borra sus gastos")).toBeVisible();
  await expect(categorias).toContainText("Comida");

  // Crear repetida y vacia
  const nombreInvalido = page.getByText("Ese nombre no es válido o ya existe");
  const nueva = page.getByRole("textbox", { name: "Nueva categoría" });
  const crear = page.getByRole("button", { name: "Crear", exact: true });
  const cantidad = await categorias.getByRole("listitem").count();
  // Nombre vacio: el aviso aparece por este envio (antes no estaba visible)
  await expect(nombreInvalido).toHaveCount(0);
  await nueva.fill("");
  await crear.click();
  await expect(nombreInvalido).toBeVisible();
  await expect(categorias.getByRole("listitem")).toHaveCount(cantidad);
  // Nombre repetido sin distinguir mayusculas
  await nueva.fill("comida");
  await crear.click();
  await expect(categorias.getByRole("listitem")).toHaveCount(cantidad);
  await expect(page.getByRole("button", { name: "Borrar Comida", exact: true })).toHaveCount(1);

  // Borrar categoria sin gastos
  await page.getByRole("button", { name: "Borrar Ocio", exact: true }).click();
  await expect(categorias).not.toContainText("Ocio");
});
