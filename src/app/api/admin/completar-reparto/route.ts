import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requiereAdmin, responderError } from "@/lib/auth";
import { completarReparto } from "@/lib/reparto";

/**
 * Completa las asignaciones pendientes del evento con un reparto válido:
 * sin autorregalos, sin repetir destinatarios y respetando lo ya elegido.
 * Con `?simular=1` solo devuelve la propuesta sin guardar nada.
 * Incluye las necesidades de cada persona secreta recién asignada para que el
 * administrador pueda comunicarlas en privado.
 */
export async function POST(peticion: Request) {
  try {
    const sesion = await requiereAdmin();
    const simular = new URL(peticion.url).searchParams.get("simular") === "1";
    const datos = await prisma.$transaction(async (transaccion) => {
      const personas = await transaccion.participante.findMany({
        where: { eventoId: sesion.eventoId, esAdmin: false },
        orderBy: { nombre: "asc" },
        select: {
          id: true, nombre: true, personaSecretaId: true,
          necesidades: {
            orderBy: { creadoEn: "asc" },
            select: { id: true, nombre: true, descripcion: true, linkReferencia: true, fotoUrl: true, regalo: { select: { participanteId: true } } },
          },
        },
      });
      const nuevas = completarReparto(personas);
      if (!nuevas) throw NextResponse.json({ ok: false, error: "No hay forma de completar el reparto con las asignaciones actuales." }, { status: 409 });
      if (!simular) {
        for (const pareja of nuevas) {
          const cambio = await transaccion.participante.updateMany({
            where: { id: pareja.participanteId, eventoId: sesion.eventoId, personaSecretaId: null },
            data: { personaSecretaId: pareja.personaSecretaId },
          });
          if (!cambio.count) throw NextResponse.json({ ok: false, error: "Las asignaciones cambiaron mientras se completaba el reparto. Intenta de nuevo." }, { status: 409 });
        }
      }
      const porId = new Map(personas.map((persona) => [persona.id, persona] as const));
      return nuevas.map((pareja) => {
        const persona = porId.get(pareja.participanteId)!;
        const secreta = porId.get(pareja.personaSecretaId)!;
        return {
          participante: { id: persona.id, nombre: persona.nombre },
          personaSecreta: {
            id: secreta.id, nombre: secreta.nombre,
            necesidades: secreta.necesidades.map((necesidad) => ({
              id: necesidad.id, nombre: necesidad.nombre, descripcion: necesidad.descripcion,
              linkReferencia: necesidad.linkReferencia, fotoUrl: necesidad.fotoUrl,
              elegidaPor: necesidad.regalo?.participanteId ?? null,
            })),
          },
        };
      });
    }, { maxWait: 10_000, timeout: 15_000 });
    return NextResponse.json({ ok: true, datos: { simulado: simular, asignaciones: datos } });
  } catch (error) {
    return responderError(error);
  }
}
