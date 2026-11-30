import { aOpciones } from "@/lib/pistas";
import type { CatalogoPistas } from "@/tipos/catalogo";
import type { Pistas, ValorPista } from "@/tipos/pistas";

const CAMPOS = [
  "altura", "complexion", "cabello", "barba",
  "social", "humor", "puntualidad", "energia",
  "comida", "musica", "hobby", "lugar", "datoCurioso",
] as const;

type Campo = (typeof CAMPOS)[number];

function planoPistas(pistas: Pistas): Record<Campo, ValorPista> {
  return {
    altura: pistas.fisico.altura, complexion: pistas.fisico.complexion,
    cabello: pistas.fisico.cabello, barba: pistas.fisico.barba,
    social: pistas.personalidad.social, humor: pistas.personalidad.humor,
    puntualidad: pistas.personalidad.puntualidad, energia: pistas.personalidad.energia,
    comida: pistas.gustos.comida, musica: pistas.gustos.musica,
    hobby: pistas.gustos.hobby, lugar: pistas.gustos.lugar,
    datoCurioso: pistas.datoCurioso,
  };
}

function planoCatalogo(catalogo: CatalogoPistas): Record<Campo, string[]> {
  return {
    altura: catalogo.fisico.altura, complexion: catalogo.fisico.complexion,
    cabello: catalogo.fisico.cabello, barba: catalogo.fisico.barba,
    social: catalogo.personalidad.social, humor: catalogo.personalidad.humor,
    puntualidad: catalogo.personalidad.puntualidad, energia: catalogo.personalidad.energia,
    comida: catalogo.gustos.comida, musica: catalogo.gustos.musica,
    hobby: catalogo.gustos.hobby, lugar: catalogo.gustos.lugar,
    datoCurioso: catalogo.datoCurioso,
  };
}

/**
 * Reduce el catálogo a las opciones que al menos un participante eligió o escribió.
 * Las respuestas propias se agregan al final, después de las opciones del catálogo.
 */
export function opcionesEnUsoDe(respuestas: Pistas[], catalogo: CatalogoPistas): CatalogoPistas {
  const usadas = new Map<Campo, Set<string>>(CAMPOS.map((campo) => [campo, new Set<string>()]));
  for (const pistas of respuestas) {
    const valores = planoPistas(pistas);
    for (const campo of CAMPOS) for (const valor of aOpciones(valores[campo])) usadas.get(campo)!.add(valor);
  }

  const base = planoCatalogo(catalogo);
  const resultado = {} as Record<Campo, string[]>;
  for (const campo of CAMPOS) {
    const enUso = usadas.get(campo)!;
    const delCatalogo = base[campo].filter((valor) => enUso.has(valor));
    const propias = [...enUso].filter((valor) => !base[campo].includes(valor));
    const combinadas = [...delCatalogo, ...propias];
    // Si nadie respondió ese campo, se conserva el catálogo para no dejar el formulario vacío.
    resultado[campo] = combinadas.length ? combinadas : base[campo];
  }

  return {
    fisico: { altura: resultado.altura, complexion: resultado.complexion, cabello: resultado.cabello, barba: resultado.barba },
    personalidad: { social: resultado.social, humor: resultado.humor, puntualidad: resultado.puntualidad, energia: resultado.energia },
    gustos: { comida: resultado.comida, musica: resultado.musica, hobby: resultado.hobby, lugar: resultado.lugar },
    datoCurioso: resultado.datoCurioso,
  };
}
