import { coinciden } from "@/lib/pistas";
import type { Pistas } from "@/tipos/pistas";

export type ResultadoCoincidencia = {
  participanteId: string;
  puntaje: number;
  aciertos: number;
  totalCampos: number;
};

export function calcularCoincidenciaIndividual(pistasJugador: Pistas, pistasCandidato: Pistas) {
  const coincidencias = [
    coinciden(pistasJugador.fisico.altura, pistasCandidato.fisico.altura),
    coinciden(pistasJugador.fisico.complexion, pistasCandidato.fisico.complexion),
    coinciden(pistasJugador.fisico.cabello, pistasCandidato.fisico.cabello),
    pistasJugador.fisico.lentes === pistasCandidato.fisico.lentes,
    coinciden(pistasJugador.fisico.barba, pistasCandidato.fisico.barba),
    coinciden(pistasJugador.personalidad.social, pistasCandidato.personalidad.social),
    coinciden(pistasJugador.personalidad.humor, pistasCandidato.personalidad.humor),
    coinciden(pistasJugador.personalidad.puntualidad, pistasCandidato.personalidad.puntualidad),
    coinciden(pistasJugador.personalidad.energia, pistasCandidato.personalidad.energia),
    coinciden(pistasJugador.gustos.comida, pistasCandidato.gustos.comida),
    coinciden(pistasJugador.gustos.musica, pistasCandidato.gustos.musica),
    coinciden(pistasJugador.gustos.hobby, pistasCandidato.gustos.hobby),
    coinciden(pistasJugador.gustos.lugar, pistasCandidato.gustos.lugar),
    coinciden(pistasJugador.datoCurioso, pistasCandidato.datoCurioso),
  ];
  const aciertos = coincidencias.filter(Boolean).length;
  const totalCampos = 14;
  return { puntaje: Math.round((aciertos / totalCampos) * 10000) / 100, aciertos, totalCampos };
}

export function calcularCoincidencias(
  pistasJugador: Pistas,
  candidatos: Array<{ participanteId: string; pistas: Pistas }>,
): ResultadoCoincidencia[] {
  // sort es estable y se aplica sobre un array nuevo: conserva empates y entradas.
  return candidatos.map((candidato) => ({
    participanteId: candidato.participanteId,
    ...calcularCoincidenciaIndividual(pistasJugador, candidato.pistas),
  })).sort((primero, segundo) => segundo.puntaje - primero.puntaje);
}
