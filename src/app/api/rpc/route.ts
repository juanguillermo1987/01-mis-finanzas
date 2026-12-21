import path from "node:path";
import { FileStorage } from "@/core/storage/file-storage";
import { apiLocal, fechaDeHoy } from "@/lib/api-local";

export const dynamic = "force-dynamic";

const METODOS = new Set([
  "hoy", "categorias", "crearCategoria", "eliminarCategoria", "guardarGasto",
  "listarGastos", "editarGasto", "eliminarGasto", "resumen",
]);

export async function POST(req: Request) {
  const { metodo, args } = (await req.json()) as { metodo: string; args: unknown[] };
  if (!METODOS.has(metodo)) return Response.json({ error: "método desconocido" }, { status: 400 });
  const api = apiLocal(new FileStorage(process.env.FINANZAS_DATA_FILE ?? path.join(process.cwd(), "data", "datos.json")), fechaDeHoy);
  const resultado = await (api as unknown as Record<string, (...a: unknown[]) => Promise<unknown>>)[metodo](...(args ?? []));
  return Response.json(resultado ?? null);
}
