import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requiereSesion, requiereEventoAbierto, responderError } from "@/lib/auth";
import { leerPistasCompletas } from "@/lib/validaciones/adivinanza";
import { leerCatalogo } from "@/lib/catalogo";
import { opcionesEnUsoDe } from "@/lib/opciones";

/**
 * Opciones que se ofrecen al armar la adivinanza: solo las que algún candidato
 * eligió del catálogo o escribió como respuesta propia.
 */
export async function GET() {
  try {
    const sesion = await requiereSesion();
    await requiereEventoAbierto(sesion.eventoId);
    const catalogo = await leerCatalogo();
    const filas = await prisma.participante.findMany({
      where: {
        eventoId: sesion.eventoId, esAdmin: false, id: { not: sesion.participanteId },
        pistas: { isNot: null }, esPersonaSecretaDe: { is: null },
      },
      select: { pistas: { select: { datos: true } } },
      orderBy: [{ creadoEn: "asc" }, { id: "asc" }],
    });
    const respuestas = filas.flatMap((fila) => {
      const pistas = fila.pistas && leerPistasCompletas(fila.pistas.datos, catalogo);
      return pistas ? [pistas] : [];
    });
    return NextResponse.json({ ok: true, datos: opcionesEnUsoDe(respuestas, catalogo) });
  } catch (error) {
    return responderError(error);
  }
}
