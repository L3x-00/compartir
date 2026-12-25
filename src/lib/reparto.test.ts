import { test } from "node:test";
import assert from "node:assert/strict";
import { completarReparto, repartoCompletable } from "./reparto";

test("completa las asignaciones pendientes sin autorregalos ni destinatarios repetidos", () => {
  const personas = [{ id: "a", personaSecretaId: "b" }, { id: "b", personaSecretaId: null }, { id: "c", personaSecretaId: null }];
  const nuevas = completarReparto(personas);
  assert.deepEqual(nuevas, [{ participanteId: "b", personaSecretaId: "c" }, { participanteId: "c", personaSecretaId: "a" }]);
  const final = personas.map((p) => nuevas!.find((n) => n.participanteId === p.id)?.personaSecretaId ?? p.personaSecretaId);
  assert.deepEqual(final, ["b", "c", "a"]);
  assert.equal(repartoCompletable(personas.map((p, i) => ({ id: p.id, personaSecretaId: final[i] }))), true);
});

test("no completa cuando el reparto ya es inválido o no hay forma válida", () => {
  assert.equal(completarReparto([{ id: "a", personaSecretaId: null }]), null);
  assert.equal(completarReparto([{ id: "a", personaSecretaId: "a" }, { id: "b", personaSecretaId: null }]), null);
  assert.equal(completarReparto([{ id: "a", personaSecretaId: "c" }, { id: "b", personaSecretaId: "c" }]), null);
  assert.equal(completarReparto([{ id: "a", personaSecretaId: "b" }, { id: "b", personaSecretaId: "c" }, { id: "c", personaSecretaId: "a" }])!.length, 0);
});

test("rechaza la segunda pareja que dejaría sola a la tercera persona", () => {
  const personas = [{ id: "a", personaSecretaId: "b" }, { id: "b", personaSecretaId: null }, { id: "c", personaSecretaId: null }];
  assert.equal(repartoCompletable(personas, { participanteId: "b", candidatoId: "a" }), false);
  assert.equal(repartoCompletable(personas, { participanteId: "b", candidatoId: "c" }), true);
});

test("acepta parejas recíprocas cuando los demás todavía pueden completar el reparto", () => {
  assert.equal(repartoCompletable([{ id: "a", personaSecretaId: "b" }, { id: "b", personaSecretaId: "a" }, { id: "c", personaSecretaId: null }, { id: "d", personaSecretaId: null }]), true);
});

test("coincide con la búsqueda exhaustiva para todos los repartos parciales de hasta cinco personas", () => {
  for (let n = 1; n <= 5; n++) {
    const ids = Array.from({ length: n }, (_, i) => String(i));
    function existe(destinos: (string | null)[], i = 0, usados = new Set<string>()): boolean {
      if (i === n) return true;
      return (destinos[i] ? [destinos[i]!] : ids).some((d) => d !== ids[i] && !usados.has(d) && existe(destinos, i + 1, new Set([...usados, d])));
    }
    function revisar(destinos: (string | null)[]) {
      if (destinos.length === n) {
        assert.equal(repartoCompletable(ids.map((id, i) => ({ id, personaSecretaId: destinos[i] }))), existe(destinos));
        return;
      }
      for (const d of [null, ...ids]) revisar([...destinos, d]);
    }
    revisar([]);
  }
});
