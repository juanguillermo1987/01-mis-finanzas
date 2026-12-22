import { test, expect } from "@playwright/test";

// Cuenta de ejemplo (nunca datos reales); correo único por corrida.
const correo = `e2e.${Date.now()}@example.com`;
const clave = "PruebaE2E-2026!";

test("registro, interfaz de gastos, cierre de sesión y login", async ({ page }) => {
  // Ruta protegida sin sesión -> login
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();

  // Registro
  await page.getByRole("link", { name: "¿No tienes cuenta? Regístrate" }).click();
  await expect(page).toHaveURL(/\/registro$/);
  await page.getByRole("textbox", { name: "Correo electrónico" }).fill(correo);
  await page.getByRole("textbox", { name: "Contraseña" }).fill(clave);
  await page.getByRole("button", { name: "Crear cuenta" }).click();

  // Pantalla principal
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: "Mis finanzas", level: 1 })).toBeVisible();
  await expect(page.getByRole("form", { name: "Registrar gasto" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Monto" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Fecha" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Categoría" })).toBeVisible();
  const medios = page.getByRole("combobox", { name: "Medio de pago" });
  await expect(medios.locator("option")).toContainText(["Elige…", "Efectivo", "Débito", "Crédito"]);
  await expect(page.getByRole("region", { name: "Resumen del mes" })).toBeVisible();

  // Categorías
  await page.getByRole("textbox", { name: "Nueva categoría" }).fill("Comida de prueba");
  await page.getByRole("button", { name: "Crear", exact: true }).click();
  await expect(page.getByRole("list", { name: "Lista de categorías" })).toContainText("Comida de prueba");

  // Cierre de sesión y verificación
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);

  // Login con la misma cuenta
  await page.getByRole("textbox", { name: "Correo electrónico" }).fill(correo);
  await page.getByRole("textbox", { name: "Contraseña" }).fill(clave);
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("button", { name: "Cerrar sesión" })).toBeVisible();
});
