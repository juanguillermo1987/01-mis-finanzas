import { test, expect, type Page } from "@playwright/test";

// Casos de docs/specs/2026-12-21-login/e2e-test-plan.md. Solo datos de ejemplo.
const clave = "claveDeEjemplo1";
let n = 0;
const marca = () => `${Date.now()}${++n}`;
const correoUnico = () => `ana+${marca()}@example.com`;

async function crearCuenta(page: Page, correo: string) {
  await page.goto("/registro");
  await page.getByRole("textbox", { name: "Correo electrónico" }).fill(correo);
  await page.getByLabel("Contraseña").fill(clave);
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText(`Hola, ${correo.toLowerCase()}`)).toBeVisible();
}

test("Caso 1 - Happy path: crear cuenta, ver la sesión y cerrarla", async ({ page }) => {
  const correo = correoUnico();
  const urls: string[] = [];
  page.on("framenavigated", (f) => urls.push(f.url()));
  page.on("request", (r) => urls.push(r.url()));

  await page.goto("/registro");
  await page.getByRole("textbox", { name: "Correo electrónico" }).fill(correo);
  await page.getByLabel("Contraseña").fill(clave);
  await page.getByRole("button", { name: "Crear cuenta" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText(`Hola, ${correo.toLowerCase()}`)).toBeVisible();
  await expect(page.getByRole("button", { name: "Cerrar sesión" })).toBeVisible();
  await expect(page.getByRole("form", { name: "Registrar gasto" })).toBeVisible();

  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText("Hola,")).toHaveCount(0);
  await expect(page.getByRole("form", { name: "Registrar gasto" })).toHaveCount(0);

  expect(urls.length).toBeGreaterThan(0);
  expect(urls.filter((u) => u.includes(clave))).toEqual([]);
});

test("Caso 2 - Fallido: credenciales incorrectas al iniciar sesión", async ({ page }) => {
  const correo = correoUnico();
  await crearCuenta(page, correo);
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/login$/);

  const error = page.locator(".login-error");
  const intentos = [
    { correo, clave: "incorrecta99" },
    { correo: `nadie+${marca()}@example.com`, clave },
  ];
  for (const i of intentos) {
    await page.getByRole("textbox", { name: "Correo electrónico" }).fill(i.correo);
    await page.getByLabel("Contraseña").fill(i.clave);
    await page.getByRole("button", { name: "Iniciar sesión" }).click();

    await expect(error).toHaveText("Correo o contraseña incorrectos.");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText("Hola,")).toHaveCount(0);
    await expect(page.getByRole("textbox", { name: "Correo electrónico" })).toHaveValue(i.correo);
    await expect(page.getByLabel("Contraseña")).toHaveValue("");
    expect(await error.textContent()).not.toMatch(/invalid|credentials|password|error/i);
  }
});

test("Caso 3 - Fallido: abrir la app sin sesión", async ({ page, context }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText("Hola,")).toHaveCount(0);
  await expect(page.getByRole("form", { name: "Registrar gasto" })).toHaveCount(0);

  const correo = correoUnico();
  await crearCuenta(page, correo);
  await context.clearCookies();
  await page.reload();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText("Hola,")).toHaveCount(0);
  await expect(page.getByRole("form", { name: "Registrar gasto" })).toHaveCount(0);

  // Sesión iniciada de nuevo
  await page.getByRole("textbox", { name: "Correo electrónico" }).fill(correo);
  await page.getByLabel("Contraseña").fill(clave);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/login");
  await expect(page).toHaveURL(/\/$/);
});
