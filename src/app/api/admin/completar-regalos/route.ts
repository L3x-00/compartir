import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { leerJSON, requiereAdmin, responderError } from "@/lib/auth";
import { participacionCompleta } from "@/lib/reglas";

const esquemaSelecciones = z.object({
  selecciones: z.array(
    z.object({
      participanteId: z.string({ required_error: "Indica quién regala.", invalid_type_error: "Revisa el participante seleccionado." }).cuid("Selecciona un participante válido."),
      necesidadId: z.string({ required_error: "Selecciona un regalo.", invalid_type_error: "Selecciona un regalo válido." }).cuid("Selecciona un regalo válido."),
    }, { required_error: "Indica el participante y el regalo.", invalid_type_error: "Revisa cada regalo seleccionado." }),
    { required_error: "Indica los regalos que faltan por elegir.", invalid_type_error: "Revisa los regalos seleccionados." },
  ).min(1, "Indica al menos un regalo por elegir.").max(200, "No se pueden completar más de 200 regalos a la vez."),
}, { required_error: "Indica los regalos que faltan por elegir.", invalid_type_error: "Revisa los regalos seleccionados." });

/**
 * Completa regalos pendientes en nombre de los participantes. Cada elección
 * debe corresponder a una necesidad de su amigo secreto, que siga libre y que
 * el participante haya completado sus dos necesidades y sus 14 pistas.
 * Con `?simular=1` solo devuelve la propuesta sin guardar nada.
 */
export async function POST(peticion: Request) {
  try {
    const sesion = await requiereAdmin();
    const simular = new URL(peticion.url).searchParams.get("simular") === "1";
    const { selecciones } = esquemaSelecciones.parse(await leerJSON(peticion));

    const participantesUnicos = new Set(selecciones.map((seleccion) => seleccion.participanteId));
    if (participantesUnicos.size !== selecciones.length) {
      throw NextResponse.json({ ok: false, error: "Cada participante solo puede tener un regalo elegido." }, { status: 400 });
    }
    const necesidadesUnicas = new Set(selecciones.map((seleccion) => seleccion.necesidadId));
    if (necesidadesUnicas.size !== selecciones.length) {
      throw NextResponse.json({ ok: false, error: "Cada necesidad solo puede ser elegida una vez." }, { status: 400 });
    }

    const datos = await prisma.$transaction(async (transaccion) => {
      const personas = await transaccion.participante.findMany({
        where: { id: { in: [...participantesUnicos] }, eventoId: sesion.eventoId, esAdmin: false },
        select: {
          id: true, nombre: true, personaSecretaId: true,
          personaSecreta: { select: { id: true, nombre: true } },
          regaloSeleccionado: { select: { necesidadId: true } },
        },
      });
      if (personas.length !== selecciones.length) {
        throw NextResponse.json({ ok: false, error: "No encontramos a uno de los participantes en este evento." }, { status: 404 });
      }
      const personaPorId = new Map(personas.map((persona) => [persona.id, persona] as const));

      const necesidades = await transaccion.necesidad.findMany({
        where: { id: { in: [...necesidadesUnicas] } },
        select: {
          id: true, nombre: true, participanteId: true,
          regalo: { select: { participanteId: true } },
          participante: { select: { nombre: true, eventoId: true } },
        },
      });
      const necesidadPorId = new Map(necesidades.map((necesidad) => [necesidad.id, necesidad] as const));

      const propuestas: {
        persona: (typeof personas)[number];
        necesidad: (typeof necesidades)[number];
      }[] = [];

      for (const seleccion of selecciones) {
        const persona = personaPorId.get(seleccion.participanteId)!;
        if (persona.regaloSeleccionado) {
          throw NextResponse.json({ ok: false, error: `${persona.nombre} ya tiene un regalo elegido.` }, { status: 409 });
        }
        if (!persona.personaSecretaId || !persona.personaSecreta) {
          throw NextResponse.json({ ok: false, error: `${persona.nombre} todavía no tiene amigo secreto.` }, { status: 409 });
        }
        const necesidad = necesidadPorId.get(seleccion.necesidadId);
        if (!necesidad || necesidad.participante.eventoId !== sesion.eventoId || persona.personaSecretaId !== necesidad.participanteId) {
          throw NextResponse.json({ ok: false, error: `La necesidad elegida no pertenece al amigo secreto de ${persona.nombre}.` }, { status: 400 });
        }
        if (necesidad.regalo) {
          throw NextResponse.json({ ok: false, error: `El regalo «${necesidad.nombre}» ya fue elegido por otra persona.` }, { status: 409 });
        }
        const completa = await participacionCompleta({ participanteId: persona.id, eventoId: sesion.eventoId, esAdmin: false }, transaccion);
        if (!completa) {
          throw NextResponse.json({ ok: false, error: `${persona.nombre} aún no completó sus dos necesidades y sus 14 pistas.` }, { status: 409 });
        }
        propuestas.push({ persona, necesidad });
      }

      if (!simular) {
        for (const { persona, necesidad } of propuestas) {
          await transaccion.regaloSeleccionado.create({ data: { participanteId: persona.id, necesidadId: necesidad.id } });
        }
      }

      return propuestas.map(({ persona, necesidad }) => ({
        participante: { id: persona.id, nombre: persona.nombre },
        personaSecreta: { id: persona.personaSecretaId!, nombre: persona.personaSecreta!.nombre },
        regalo: { necesidadId: necesidad.id, nombre: necesidad.nombre },
      }));
    }, { maxWait: 10_000, timeout: 15_000 });

    return NextResponse.json({ ok: true, datos: { simulado: simular, selecciones: datos } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2034", "P2028"].includes(error.code)) {
      return NextResponse.json({ ok: false, error: "El regalo ya fue elegido o cambió mientras se guardaba. Revisa las selecciones." }, { status: 409 });
    }
    return responderError(error);
  }
}
