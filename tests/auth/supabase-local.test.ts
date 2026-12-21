// Integración real (T1): necesita Docker abierto y `npx supabase start`.
// Si el servicio local no responde, las pruebas se saltan con un aviso visible.
import { describe, it, expect, beforeAll } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";

function leerEnv(): Record<string, string> {
  if (!existsSync(".env.local")) return {};
  return Object.fromEntries(
    readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    }),
  );
}

const env = leerEnv();
const URL = env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY = env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
let vivo = false;
let supabase: SupabaseClient;
const marca = Date.now();
const correo = (n: string) => `ana+${n}${marca}@ejemplo.com`;

beforeAll(async () => {
  try {
    const r = await fetch(`${URL}/auth/v1/health`, { headers: { apikey: KEY }, signal: AbortSignal.timeout(3000) });
    vivo = r.ok;
  } catch {
    vivo = false;
  }
  if (!vivo) console.warn("⚠ Supabase local no responde: se saltan las pruebas de integración. Corre `npx supabase start`.");
  supabase = createClient(URL || "http://127.0.0.1:1", KEY || "x", { auth: { persistSession: false } });
});

describe("Supabase local (T1)", () => {
  it("(d) la URL es local, .env.local está ignorado por git y existe el ejemplo (NF3)", () => {
    expect(URL).toMatch(/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/);
    expect(execSync("git check-ignore .env.local", { encoding: "utf8" }).trim()).toBe(".env.local");
    expect(existsSync(".env.local.example")).toBe(true);
    expect(readFileSync(".env.local.example", "utf8")).not.toMatch(/eyJ/);
  });

  it("(a) una contraseña de 7 caracteres es rechazada como débil (R1.3)", async (ctx) => {
    if (!vivo) return ctx.skip();
    const { data, error } = await supabase.auth.signUp({ email: correo("corta"), password: "corta12" });
    expect(error?.code).toBe("weak_password");
    expect(data.session).toBeNull();
  });

  it("(b) con 8 o más caracteres crea la cuenta y devuelve sesión sin confirmar el correo", async (ctx) => {
    if (!vivo) return ctx.skip();
    const { data, error } = await supabase.auth.signUp({ email: correo("ok"), password: "claveDeEjemplo1" });
    expect(error).toBeNull();
    expect(data.session).not.toBeNull();
  });

  it("(c) iniciar sesión con el correo en otras mayúsculas entra a la misma cuenta", async (ctx) => {
    if (!vivo) return ctx.skip();
    const { data, error } = await supabase.auth.signInWithPassword({ email: correo("ok").replace("ana", "Ana"), password: "claveDeEjemplo1" });
    expect(error).toBeNull();
    expect(data.user?.email).toBe(correo("ok"));
  });
});
