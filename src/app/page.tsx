import { redirect } from "next/navigation";
import { Aplicacion } from "@/components/Aplicacion";
import { BarraSesion } from "@/components/BarraSesion";
import { crearClienteServidor } from "@/lib/supabase/servidor";

export default async function Inicio() {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getUser();
  // La guardia ya impide llegar aquí sin sesión; esto es una segunda red de seguridad.
  if (!data.user?.email) redirect("/login");

  return (
    <>
      <BarraSesion correo={data.user.email} />
      <Aplicacion />
    </>
  );
}
