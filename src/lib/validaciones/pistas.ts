import { z } from "zod";
import { CATALOGO_POR_DEFECTO } from "@/lib/constantes";
import type { CatalogoPistas } from "@/tipos/catalogo";

const mensajeOpcion = { errorMap: () => ({ message: "Elige una de las opciones disponibles." }) };
const mensajeCategoria = {
  required_error: "Completa esta categoría de pistas.",
  invalid_type_error: "Revisa las opciones de esta categoría.",
};
export const MAX_OPCIONES_PISTA = 3;

/** Acepta el texto guardado antes del cambio y lo convierte en lista. */
function opciones(valores: string[]) {
  const permitidas = z.enum(valores as [string, ...string[]], mensajeOpcion);
  const tope = Math.min(MAX_OPCIONES_PISTA, valores.length);
  return z.preprocess(
    (dato) => typeof dato === "string" ? [dato] : dato,
    z.array(permitidas, { required_error: "Elige al menos una opción." })
      .min(1, "Elige al menos una opción.")
      .max(tope, `Puedes elegir hasta ${tope} opciones.`),
  );
}

/** El catálogo puede cambiar en el panel, así que el esquema se construye con él. */
export function crearEsquemaPistas(catalogo: CatalogoPistas = CATALOGO_POR_DEFECTO) {
  return z.object({
    fisico: z.object({
      altura: opciones(catalogo.fisico.altura), complexion: opciones(catalogo.fisico.complexion),
      cabello: opciones(catalogo.fisico.cabello), lentes: z.boolean({ required_error: "Indica si usas lentes.", invalid_type_error: "Elige sí o no para el uso de lentes." }),
      barba: opciones(catalogo.fisico.barba),
    }, mensajeCategoria),
    personalidad: z.object({
      social: opciones(catalogo.personalidad.social), humor: opciones(catalogo.personalidad.humor),
      puntualidad: opciones(catalogo.personalidad.puntualidad), energia: opciones(catalogo.personalidad.energia),
    }, mensajeCategoria),
    gustos: z.object({
      comida: opciones(catalogo.gustos.comida), musica: opciones(catalogo.gustos.musica),
      hobby: opciones(catalogo.gustos.hobby), lugar: opciones(catalogo.gustos.lugar),
    }, mensajeCategoria),
    datoCurioso: opciones(catalogo.datoCurioso),
  }, { required_error: "Completa tus pistas.", invalid_type_error: "Revisa los datos de tus pistas." });
}

export const esquemaPistas = crearEsquemaPistas();
