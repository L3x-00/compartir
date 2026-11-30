"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Boton } from "@/componentes/ui/Boton";
import { Entrada } from "@/componentes/ui/Entrada";
import { Modal } from "@/componentes/ui/Modal";
import { usarReducirMovimiento } from "@/hooks/usarReducirMovimiento";
import { usarSonido } from "@/hooks/usarSonido";
import { mensajeParticipante, pedir } from "./peticionesParticipante";

function normalizar(nombre: string) {
  return nombre.toLocaleLowerCase("es").normalize("NFD").replace(/\p{M}/gu, "").trim();
}

/** Borrado con confirmación escrita: la acción retira datos y referencias del participante. */
export function EliminarParticipante({ id, nombre, cerrado }: { id: string; nombre: string; cerrado: boolean }) {
  const router = useRouter();
  const reducido = usarReducirMovimiento();
  const { reproducir } = usarSonido();
  const [abierto, abrir] = useState(false);
  const [palabra, cambiarPalabra] = useState("");
  const [guardando, cambiarGuardando] = useState(false);
  const [error, cambiarError] = useState("");
  const bloqueo = useRef(false);
  const valido = normalizar(palabra) === normalizar(nombre);

  function abrirDialogo() {
    cambiarPalabra("");
    cambiarError("");
    abrir(true);
  }

  async function eliminar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!valido || bloqueo.current || cerrado) return;
    bloqueo.current = true;
    cambiarGuardando(true);
    cambiarError("");
    try {
      await pedir(`/api/admin/participantes/${id}`, { method: "DELETE" });
      abrir(false);
      reproducir("acierto");
      toast.success(`${nombre} fue eliminado del evento.`);
      router.refresh();
    } catch (fallo) {
      const mensaje = mensajeParticipante(fallo, router.replace);
      cambiarError(mensaje);
      toast.error(mensaje);
      reproducir("error");
    } finally {
      bloqueo.current = false;
      cambiarGuardando(false);
    }
  }

  return <>
    <button type="button" className="admin-eliminar" aria-label={`Eliminar a ${nombre}`}
      title={cerrado ? "El evento está cerrado: no se pueden eliminar participantes" : `Eliminar a ${nombre}`}
      disabled={cerrado} onClick={abrirDialogo}>
      <Trash2 size={17} aria-hidden="true" />
    </button>
    <Modal abierto={abierto} titulo="¿Eliminar a este participante?" cerrable={!guardando}
      alCerrar={() => { if (!bloqueo.current) abrir(false); }}>
      <form className="admin-formulario" onSubmit={eliminar}>
        <p>Vas a eliminar a <strong>{nombre}</strong>. Se borrarán su foto, sus necesidades, sus pistas y su regalo elegido. <strong>Esta acción no se puede deshacer.</strong></p>
        <p className="admin-aviso">Si alguien lo tenía como persona secreta, quedará sin asignación. Si alguien había elegido una necesidad suya, ese regalo quedará sin elegir.</p>
        <Entrada etiqueta={`Escribe ${nombre} para confirmar`} value={palabra}
          onChange={(evento) => cambiarPalabra(evento.target.value)} disabled={guardando} autoComplete="off" />
        {error && <p className="error-participante" role="alert">{error}</p>}
        <div className="acciones-participante">
          <Boton variante="fantasma" disabled={guardando} onClick={() => abrir(false)}>Cancelar</Boton>
          <Boton type="submit" variante="peligro" icono={Trash2} cargando={guardando} disabled={!valido}>Eliminar participante</Boton>
        </div>
      </form>
    </Modal>
  </>;
}
