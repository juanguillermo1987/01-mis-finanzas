import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { decidirRuta } from "@/core/auth/decidir-ruta";

/**
 * Guardia: corre antes de cada pantalla. Pregunta a Supabase quién es el usuario (y renueva la sesión),
 * y con `decidirRuta` deja pasar o redirige. Toda respuesta lleva `no-store` para que el botón "atrás"
 * del navegador no muestre una pantalla guardada tras cerrar sesión (R3.3).
 */
export async function proxy(request: NextRequest) {
  let respuesta = NextResponse.next({ request });

  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookies) => {
        cookies.forEach(({ name, value }) => request.cookies.set(name, value));
        respuesta = NextResponse.next({ request });
        cookies.forEach(({ name, value, options }) => respuesta.cookies.set(name, value, options));
      },
    },
  });

  // Sin usuario, con error o si el servicio no responde: se trata como "sin sesión" (R4.4).
  let haySesion = false;
  try {
    const { data, error } = await supabase.auth.getUser();
    haySesion = !error && !!data?.user;
  } catch {
    haySesion = false;
  }

  const decision = decidirRuta(haySesion, request.nextUrl.pathname);
  if (decision !== "pasar") {
    const redireccion = NextResponse.redirect(new URL(decision.redirigir, request.url));
    respuesta.cookies.getAll().forEach((c) => redireccion.cookies.set(c));
    redireccion.headers.set("Cache-Control", "no-store");
    return redireccion;
  }

  respuesta.headers.set("Cache-Control", "no-store");
  return respuesta;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
