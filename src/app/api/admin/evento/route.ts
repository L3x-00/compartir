import { NextResponse } from "next/server";
import { z } from "zod";
import { leerJSON, requiereAdmin, responderError } from "@/lib/auth";
import { actualizarEventoAdmin } from "@/lib/evento";

const esquemaEvento = z.object({
  nombre: z.string({ invalid_type_error: "El nombre debe ser un texto." }).trim().min(2, "Escribe un nombre de al menos 2 caracteres.").max(100, "El nombre puede tener hasta 100 caracteres.").optional(),
  fechaLimite: z.string({ invalid_type_error: "La fecha límite debe ser un texto con fecha y hora." })
    .datetime({ offset: true, message: "Envía una fecha y hora ISO válidas, incluyendo la zona horaria." })
    .refine((fecha) => Date.parse(fecha) > Date.now(), "La fecha límite debe ser futura.").optional(),
  reabrir: z.literal(true, { invalid_type_error: "Indica reabrir: true para reabrir el evento." }).optional(),
}, { required_error: "Indica qué dato del evento quieres cambiar.", invalid_type_error: "Revisa los datos del evento." })
  .strict("Solo puedes cambiar el nombre, la fecha límite o reabrir el evento.")
  .refine((datos) => datos.nombre !== undefined || datos.fechaLimite !== undefined || datos.reabrir === true, "Indica el nombre, la fecha límite o si quieres reabrir el evento.");

// El administrador puede editar el evento aunque esté cerrado: una fecha futura lo aplaza y lo reabre.
export async function PUT(peticion: Request) {
  try {
    const sesion = await requiereAdmin();
    const datos = esquemaEvento.parse(await leerJSON(peticion));
    const evento = await actualizarEventoAdmin(sesion.eventoId, {
      nombre: datos.nombre,
      fechaLimite: datos.fechaLimite ? new Date(datos.fechaLimite) : undefined,
      reabrir: datos.reabrir,
    });
    return NextResponse.json({ ok: true, datos: evento });
  } catch (error) {
    return responderError(error);
  }
}
