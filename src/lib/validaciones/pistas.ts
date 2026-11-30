import { z } from "zod";
import { CATALOGO_POR_DEFECTO } from "@/lib/constantes";
import type { CatalogoPistas } from "@/tipos/catalogo";

const mensajeCategoria = {
  required_error: "Completa esta categoría de pistas.",
  invalid_type_error: "Revisa las opciones de esta categoría.",
};
export const MAX_OPCIONES_PISTA = 3;
export const MAX_LARGO_OPCION_PISTA = 80;

const textoOpcion = z.string({ required_error: "Escribe una opción." })
  .trim()
  .min(1, "La opción no puede estar vacía.")
  .max(MAX_LARGO_OPCION_PISTA, `Cada opción puede tener hasta ${MAX_LARGO_OPCION_PISTA} caracteres.`);

/** Acepta el formato antiguo (texto) y el nuevo (lista), incluidas las respuestas propias. */
function opciones() {
  return z.preprocess(
    (dato) => typeof dato === "string" ? [dato] : dato,
    z.array(textoOpcion, { required_error: "Elige al menos una opción." })
      .min(1, "Elige al menos una opción.")
      .max(MAX_OPCIONES_PISTA, `Puedes elegir hasta ${MAX_OPCIONES_PISTA} opciones.`)
      .refine((valores) => new Set(valores.map((valor) => valor.toLocaleLowerCase("es"))).size === valores.length,
        "No repitas la misma opción en una pista."),
  );
}

/**
 * El catálogo puede cambiar en el panel, así que el esquema se construye con él.
 * Las respuestas propias no se limitan al catálogo: se validan como texto corto.
 */
export function crearEsquemaPistas(_catalogo: CatalogoPistas = CATALOGO_POR_DEFECTO) {
  return z.object({
    fisico: z.object({
      altura: opciones(), complexion: opciones(),
      cabello: opciones(), lentes: z.boolean({ required_error: "Indica si usas lentes.", invalid_type_error: "Elige sí o no para el uso de lentes." }),
      barba: opciones(),
    }, mensajeCategoria),
    personalidad: z.object({
      social: opciones(), humor: opciones(),
      puntualidad: opciones(), energia: opciones(),
    }, mensajeCategoria),
    gustos: z.object({
      comida: opciones(), musica: opciones(),
      hobby: opciones(), lugar: opciones(),
    }, mensajeCategoria),
    datoCurioso: opciones(),
  }, { required_error: "Completa tus pistas.", invalid_type_error: "Revisa los datos de tus pistas." });
}

export const esquemaPistas = crearEsquemaPistas();
