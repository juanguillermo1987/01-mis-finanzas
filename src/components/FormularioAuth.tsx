"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { validarCredenciales, type ErroresCampos, type Modo } from "@/core/auth/validar-credenciales";
import type { ResultadoAuth } from "@/core/auth/servicio-auth";

type Props = {
  modo: Modo;
  /** Lo que pasa al enviar un formulario válido (llamar al servicio). Devuelve el resultado ya en español. */
  alEnviar: (correo: string, contrasena: string) => Promise<ResultadoAuth>;
};

/** Formulario de correo y contraseña para /registro y /login: errores junto a cada campo y contraseña oculta. */
export function FormularioAuth({ modo, alEnviar }: Props) {
  const esRegistro = modo === "registro";
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [campos, setCampos] = useState<ErroresCampos>({});
  const [general, setGeneral] = useState<string | undefined>();
  const [enviando, setEnviando] = useState(false);

  async function enviar(ev: FormEvent) {
    ev.preventDefault();
    setGeneral(undefined);
    const invalidos = validarCredenciales(correo, contrasena, modo);
    setCampos(invalidos);
    if (invalidos.correo || invalidos.contrasena) return;

    setEnviando(true);
    try {
      const r = await alEnviar(correo.trim(), contrasena);
      if (!r.ok) {
        setCampos(r.campos ?? {});
        setGeneral(r.general);
        setContrasena(""); // se conserva el correo, se vacía la contraseña (R5.2)
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="app login">
      <h1>{esRegistro ? "Crear cuenta" : "Iniciar sesión"}</h1>
      <form method="post" className="login-form" onSubmit={enviar} noValidate>
        <div className="login-campo">
          <label htmlFor="correo">Correo electrónico</label>
          <input
            id="correo"
            type="email"
            name="correo"
            autoComplete="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            aria-invalid={!!campos.correo}
            aria-describedby={campos.correo ? "error-correo" : undefined}
          />
          {campos.correo && <span id="error-correo" className="login-error" role="alert">{campos.correo}</span>}
        </div>
        <div className="login-campo">
          <label htmlFor="contrasena">Contraseña</label>
          <input
            id="contrasena"
            type="password"
            name="contrasena"
            autoComplete={esRegistro ? "new-password" : "current-password"}
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
            aria-invalid={!!campos.contrasena}
            aria-describedby={campos.contrasena ? "error-contrasena" : undefined}
          />
          {campos.contrasena && <span id="error-contrasena" className="login-error" role="alert">{campos.contrasena}</span>}
        </div>
        {general && <p className="login-error" role="alert">{general}</p>}
        <button type="submit" className="login-boton" disabled={enviando}>
          {esRegistro ? "Crear cuenta" : "Iniciar sesión"}
        </button>
      </form>
      <p className="login-enlace">
        {esRegistro ? <Link href="/login">¿Ya tienes cuenta? Inicia sesión</Link> : <Link href="/registro">¿No tienes cuenta? Regístrate</Link>}
      </p>
    </main>
  );
}
