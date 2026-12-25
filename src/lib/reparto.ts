type PersonaReparto = { id: string; personaSecretaId: string | null };

/** Comprueba si se puede completar el reparto sin repetir destinatarios ni autorregalos. */
export function repartoCompletable(personas: PersonaReparto[], eleccion?: { participanteId: string; candidatoId: string }): boolean {
  const ids = new Set(personas.map((p) => p.id));
  const ocupados = new Set<string>();
  const pendientes: string[] = [];
  for (const persona of personas) {
    const destino = eleccion?.participanteId === persona.id ? eleccion.candidatoId : persona.personaSecretaId;
    if (!destino) { pendientes.push(persona.id); continue; }
    if (destino === persona.id || !ids.has(destino) || ocupados.has(destino)) return false;
    ocupados.add(destino);
  }
  const disponibles = [...ids].filter((id) => !ocupados.has(id));
  const asignados = new Map<string, string>();
  function buscar(jugador: string, visitados: Set<string>): boolean {
    for (const destino of disponibles) {
      if (destino === jugador || visitados.has(destino)) continue;
      visitados.add(destino);
      const anterior = asignados.get(destino);
      if (!anterior || buscar(anterior, visitados)) { asignados.set(destino, jugador); return true; }
    }
    return false;
  }
  return pendientes.every((jugador) => buscar(jugador, new Set()));
}

export type ParejaNueva = { participanteId: string; personaSecretaId: string };

/**
 * Asigna a quienes aún no tienen persona secreta con un reparto válido: sin
 * autorregalos, sin repetir destinatarios y respetando lo ya elegido.
 * Devuelve las parejas nuevas en orden, o null si no hay forma de completarlo.
 */
export function completarReparto(personas: PersonaReparto[]): ParejaNueva[] | null {
  const ids = personas.map((p) => p.id);
  const idSet = new Set(ids);
  const ocupados = new Set<string>();
  const pendientes: string[] = [];
  for (const persona of personas) {
    if (!persona.personaSecretaId) { pendientes.push(persona.id); continue; }
    if (persona.personaSecretaId === persona.id || !idSet.has(persona.personaSecretaId) || ocupados.has(persona.personaSecretaId)) return null;
    ocupados.add(persona.personaSecretaId);
  }
  const disponibles = ids.filter((id) => !ocupados.has(id));
  if (pendientes.length !== disponibles.length) return null;
  if (pendientes.length === 1 && pendientes[0] === disponibles[0]) return null;
  const asignado = new Map<string, string>();
  function buscar(indice: number, usados: Set<string>): boolean {
    if (indice === pendientes.length) return true;
    const jugador = pendientes[indice];
    for (const destino of disponibles) {
      if (destino === jugador || usados.has(destino)) continue;
      usados.add(destino);
      asignado.set(jugador, destino);
      if (buscar(indice + 1, usados)) return true;
      usados.delete(destino);
      asignado.delete(jugador);
    }
    return false;
  }
  if (!buscar(0, new Set())) return null;
  return pendientes.map((participanteId) => ({ participanteId, personaSecretaId: asignado.get(participanteId)! }));
}
