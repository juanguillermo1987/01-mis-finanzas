import { Aplicacion } from "@/components/Aplicacion";
import { CerrarSesion } from "@/components/CerrarSesion";

export default function Home() {
  return (
    <>
      <CerrarSesion />
      <Aplicacion />
    </>
  );
}
