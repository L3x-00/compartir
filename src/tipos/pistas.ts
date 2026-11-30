/** Una pista admite una opción (formato antiguo) o varias (formato nuevo). */
export type ValorPista = string | string[];

export type PistasFisico = {
  altura: ValorPista;
  complexion: ValorPista;
  cabello: ValorPista;
  lentes: boolean;
  barba: ValorPista;
};

export type PistasPersonalidad = {
  social: ValorPista;
  humor: ValorPista;
  puntualidad: ValorPista;
  energia: ValorPista;
};

export type PistasGustos = {
  comida: ValorPista;
  musica: ValorPista;
  hobby: ValorPista;
  lugar: ValorPista;
};

export type Pistas = {
  fisico: PistasFisico;
  personalidad: PistasPersonalidad;
  gustos: PistasGustos;
  datoCurioso: ValorPista;
};
