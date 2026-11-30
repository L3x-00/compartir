import { NextResponse } from "next/server";
import { eliminarFoto } from "@/lib/archivos";
import { requiereAdmin, requiereEventoAbierto, responderError } from "@/lib/auth";
import { conEventoAbierto } from "@/lib/evento";

/**
 * Elimina definitivamente a un participante del evento activo.
 * Las cascadas retiran sus necesidades, pistas, fotos y regalo elegido; quien lo
 * tenía como persona secreta queda sin asignación para volver a elegir.
 */
export async function DELETE(_peticion: Request, contexto: { params: Promise<{ id: string }> }) {
  try {
    const sesion = await requiereAdmin();
    await requiereEventoAbierto(sesion.eventoId);
    const { id } = await contexto.params;
    const eliminado = await conEventoAbierto(sesion.eventoId, async (transaccion) => {
      const persona = await transaccion.participante.findFirst({
        where: { id, eventoId: sesion.eventoId, esAdmin: false },
        select: {
          id: true, nombre: true, fotoUrl: true,
          necesidades: { select: { fotoUrl: true } },
          fotos: { select: { url: true } },
        },
      });
      if (!persona) throw NextResponse.json({ ok: false, error: "Participante no encontrado en este evento." }, { status: 404 });
      const fotos = new Set<string>();
      if (persona.fotoUrl) fotos.add(persona.fotoUrl);
      for (const necesidad of persona.necesidades) if (necesidad.fotoUrl) fotos.add(necesidad.fotoUrl);
      for (const foto of persona.fotos) fotos.add(foto.url);
      await transaccion.participante.delete({ where: { id: persona.id } });
      return { nombre: persona.nombre, fotos: [...fotos] };
    });
    for (const url of eliminado.fotos) {
      try { await eliminarFoto(url); }
      catch (error) { console.error("No se pudo borrar una foto del participante eliminado:", error); }
    }
    return NextResponse.json({ ok: true, datos: { id, nombre: eliminado.nombre } });
  } catch (error) {
    return responderError(error);
  }
}
