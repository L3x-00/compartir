import type { ValorPista } from "@/tipos/pistas";

/** Normaliza el formato antiguo (texto) y el nuevo (lista) a una lista de opciones. */
export function aOpciones(valor: ValorPista | null | undefined): string[] {
  if (Array.isArray(valor)) return valor.filter((opcion) => typeof opcion === "string" && opcion.trim() !== "");
  return typeof valor === "string" && valor.trim() !== "" ? [valor] : [];
}

/** Dos pistas coinciden si comparten al menos una opción. */
export function coinciden(jugador: ValorPista, candidato: ValorPista): boolean {
  const opciones = new Set(aOpciones(candidato));
  return aOpciones(jugador).some((opcion) => opciones.has(opcion));
}

export function tieneRespuesta(valor: ValorPista | null | undefined): boolean {
  return aOpciones(valor).length > 0;
}
