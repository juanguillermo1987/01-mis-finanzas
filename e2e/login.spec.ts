import { test, expect, type Page, type BrowserContext } from "@playwright/test";

// Recorrido del login (T12) en Chrome real contra Supabase local. Solo datos de ejemplo.
const clave = "claveDeEjemplo1";
let n = 0;
const correoUnico = () => `ana+${Date.now()}${++n}@example.com`;

async function crearCuenta(page: Page, correo: string) {
  await page.goto("/registro");
  await page.getByRole("textbox", { name: "Correo electrónico" }).fill(correo);
  await page.getByLabel("Contraseña").fill(clave);
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText(`Hola, ${correo}`)).toBeVisible();
}

test("R3.3: tras cerrar sesión, 'atrás' termina en /login sin datos de la app", async ({ page }) => {
  const correo = correoUnico();
  await crearCuenta(page, correo);
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText("Hola,")).toHaveCount(0);
  await expect(page.getByRole("form", { name: "Registrar gasto" })).toHaveCount(0);
});

test("R4.3: recargar y abrir una pestaña nueva con las mismas cookies mantiene la sesión", async ({ page, context }) => {
  const correo = correoUnico();
  await crearCuenta(page, correo);
  await page.reload();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText(`Hola, ${correo}`)).toBeVisible();

  const otra = await context.newPage();
  await otra.goto("/");
  await expect(otra).toHaveURL(/\/$/);
  await expect(otra.getByText(`Hola, ${correo}`)).toBeVisible();
});

test("R4.4: sin cookies de sesión, recargar lleva a /login", async ({ page, context }: { page: Page; context: BrowserContext }) => {
  await crearCuenta(page, correoUnico());
  await context.clearCookies();
  await page.reload();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText("Hola,")).toHaveCount(0);
});

test("NF1, NF2 y NF3: contraseña fuera de la URL, todo en español y solo peticiones locales", async ({ page }) => {
  const urls: string[] = [];
  page.on("framenavigated", (f) => urls.push(f.url()));
  page.on("request", (r) => urls.push(r.url()));

  // NF2: idioma y textos de /login y /registro
  await page.goto("/login");
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByLabel("Contraseña")).toHaveAttribute("type", "password");
  await page.goto("/registro");
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByLabel("Contraseña")).toHaveAttribute("type", "password");

  // NF1: tras enviar con una cuenta nueva, la contraseña no aparece en ninguna URL
  const correo = correoUnico();
  await crearCuenta(page, correo);
  await expect(page.locator("html")).toHaveAttribute("lang", "es");

  // NF2: un correo inexistente en /login muestra el mensaje en español
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole("textbox", { name: "Correo electrónico" }).fill(`nadie+${Date.now()}@example.com`);
  await page.getByLabel("Contraseña").fill(clave);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  const error = page.locator(".login-error");
  await expect(error).toHaveText("Correo o contraseña incorrectos.");
  expect(await error.textContent()).not.toMatch(/invalid|credentials|password|error/i);

  expect(urls.length).toBeGreaterThan(0);
  expect(urls.filter((u) => u.includes(clave))).toEqual([]); // NF1
  const externas = urls.filter((u) => /^https?:/.test(u) && !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(u));
  expect(externas).toEqual([]); // NF3
});
