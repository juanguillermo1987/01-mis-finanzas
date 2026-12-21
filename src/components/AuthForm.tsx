"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { validateCredentials, type ErroresCampos, type Modo } from "@/lib/auth/validate-credentials";
import type { Resultado } from "@/lib/auth/autenticar";

type Props = {
  modo: Modo;
  /** Acción de envío: valida de nuevo, llama al servicio y devuelve el resultado ya traducido. */
  enviar: (email: string, password: string) => Promise<Resultado>;
};

/** Formulario de correo y contraseña para /login y /registro. Textos según design.md. */
export function AuthForm({ modo, enviar }: Props) {
  const esRegistro = modo === "registro";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [campos, setCampos] = useState<ErroresCampos>({});
  const [general, setGeneral] = useState<string | undefined>();
  const [enviando, setEnviando] = useState(false);
  const [verPassword, setVerPassword] = useState(false);

  async function alEnviar(ev: FormEvent) {
    ev.preventDefault();
    setGeneral(undefined);
    const invalidos = validateCredentials(email, password, modo);
    setCampos(invalidos);
    if (invalidos.email || invalidos.password) return;

    setEnviando(true);
    try {
      const r = await enviar(email.trim(), password);
      if (!r.ok) {
        setCampos(r.campos ?? {});
        setGeneral(r.general);
        setPassword(""); // se conserva el correo, se borra la contraseña
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="app login">
      <h1>{esRegistro ? "Crear cuenta" : "Iniciar sesión"}</h1>
      <form method="post" className="login-form" onSubmit={alEnviar} noValidate>
        <label className="login-campo">
          Correo electrónico
          <input type="email" name="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          {campos.email && <span className="login-error" role="alert">{campos.email}</span>}
        </label>
        <label className="login-campo">
          Contraseña
          <span className="login-password">
            <input
              type={verPassword ? "text" : "password"}
              name="password"
              autoComplete={esRegistro ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="login-ojo"
              onClick={() => setVerPassword((v) => !v)}
              aria-label={verPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              aria-pressed={verPassword}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
                {verPassword && <path d="M3 3l18 18" />}
              </svg>
            </button>
          </span>
          {campos.password && <span className="login-error" role="alert">{campos.password}</span>}
        </label>
        {general && <p className="login-error" role="alert">{general}</p>}
        <button type="submit" className="login-boton" disabled={enviando}>
          {esRegistro ? "Crear cuenta" : "Iniciar sesión"}
        </button>
      </form>
      <p className="login-enlace">
        {esRegistro ? (
          <Link href="/login">¿Ya tienes cuenta? Inicia sesión</Link>
        ) : (
          <Link href="/registro">¿No tienes cuenta? Regístrate</Link>
        )}
      </p>
    </main>
  );
}
