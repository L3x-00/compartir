import { NextResponse } from "next/server";
import { leerCatalogo, guardarCatalogo, esquemaCatalogo, opcionesEnUso } from "@/lib/catalogo";
import { leerJSON, requiereAdmin, responderError } from "@/lib/auth";

export async function GET() {
  try {
    await requiereAdmin();
    return NextResponse.json({ ok: true, datos: await leerCatalogo() });
  } catch (error) {
    return responderError(error);
  }
}

export async function PUT(peticion: Request) {
  try {
    await requiereAdmin();
    const datos = esquemaCatalogo.parse(await leerJSON(peticion));
    const enUso = await opcionesEnUso(await leerCatalogo(), datos);
    if (enUso.length) {
      return NextResponse.json({ ok: false, error: `No puedes quitar opciones que ya eligió un participante: ${enUso.join(", ")}.` }, { status: 409 });
    }
    const catalogo = await guardarCatalogo(datos);
    return NextResponse.json({ ok: true, datos: catalogo });
  } catch (error) {
    return responderError(error);
  }
}
