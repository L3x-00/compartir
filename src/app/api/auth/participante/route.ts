import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { crearSesion, leerJSON, responderError } from "@/lib/auth";
import { obtenerEventoActivo, verificarCierreAutomatico } from "@/lib/evento";
import { esquemaIngresoParticipante } from "@/lib/validaciones/participante";
import { verificarPin } from "@/lib/pin";

const DNI_DESCONOCIDO = "Ese DNI no está registrado en este evento. Revisa el número o crea tu registro.";

/** Abre la sesión de un participante usando como clave el DNI con el que se registró. */
export async function POST(peticion: Request) {
  try {
    const { dni } = esquemaIngresoParticipante.parse(await leerJSON(peticion));
    const encontrado = await obtenerEventoActivo();
    if (!encontrado) return NextResponse.json({ ok: false, error: "No hay evento disponible." }, { status: 404 });
    const evento = await verificarCierreAutomatico(encontrado);
    const personas = await prisma.participante.findMany({
      where: { eventoId: evento.id, esAdmin: false },
      select: { id: true, nombre: true, pin: true, regaloSeleccionado: { select: { id: true } } },
    });
    const coincidencias = personas.filter((persona) => verificarPin(persona.pin, dni));
    if (!coincidencias.length) return NextResponse.json({ ok: false, error: DNI_DESCONOCIDO }, { status: 401 });
    if (coincidencias.length > 1) {
      return NextResponse.json({ ok: false, error: "Ese DNI coincide con varios participantes. Abre tu panel desde el registro escribiendo tu nombre." }, { status: 409 });
    }
    const persona = coincidencias[0];
    await crearSesion(persona.id, evento.id, false);
    return NextResponse.json({ ok: true, datos: {
      participanteId: persona.id, nombre: persona.nombre, cerrado: evento.cerrado,
      tieneRegaloSeleccionado: Boolean(persona.regaloSeleccionado), esReingreso: true,
    } });
  } catch (error) {
    return responderError(error);
  }
}
