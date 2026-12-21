import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const RUTAS_PUBLICAS = ["/login", "/registro"];

// Guardia de sesión: sin sesión todo lleva a /login; con sesión, /login lleva a /.
export async function proxy(request: NextRequest) {
  let respuesta = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookies) => {
          cookies.forEach(({ name, value }) => request.cookies.set(name, value));
          respuesta = NextResponse.next({ request });
          cookies.forEach(({ name, value, options }) => respuesta.cookies.set(name, value, options));
        },
      },
    },
  );

  // getUser valida la sesión con el servidor (no solo lee la cookie).
  const { data } = await supabase.auth.getUser();
  const publica = RUTAS_PUBLICAS.includes(request.nextUrl.pathname);

  let destino: string | null = null;
  if (!data.user && !publica) destino = "/login";
  else if (data.user && publica) destino = "/";

  if (destino) {
    const redireccion = NextResponse.redirect(new URL(destino, request.url));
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
