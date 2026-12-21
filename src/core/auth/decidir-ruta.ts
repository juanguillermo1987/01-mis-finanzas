const PUBLICAS = ["/login", "/registro"];

export type DecisionRuta = "pasar" | { redirigir: "/login" | "/" };

/** Dice si una ruta pasa o a dónde se redirige, según haya sesión o no (R4.1, R4.2). No lanza. */
export function decidirRuta(haySesion: boolean, ruta: string): DecisionRuta {
  const esPublica = PUBLICAS.includes(ruta);
  if (!haySesion && !esPublica) return { redirigir: "/login" };
  if (haySesion && esPublica) return { redirigir: "/" };
  return "pasar";
}
