"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Fingerprint, RefreshCw, Save } from "lucide-react";
import { toast } from "sonner";
import { Boton } from "@/componentes/ui/Boton";
import { AvatarPersona } from "@/componentes/ui/AvatarPersona";
import { Cargador } from "@/componentes/ui/Cargador";
import { CATALOGO_POR_DEFECTO } from "@/lib/constantes";
import { aOpciones } from "@/lib/pistas";
import { crearEsquemaPistas } from "@/lib/validaciones/pistas";
import type { CatalogoPistas } from "@/tipos/catalogo";
import type { Pistas } from "@/tipos/pistas";
import { conJSON, ErrorParticipante, pedir } from "./peticionesParticipante";

const CLAVE_SELECCION = "cn:admin-pistas-seleccion";

type PersonaPistas = { id: string; nombre: string; fotoUrl: string | null; pistas: Pistas | null };
type Grupo = { titulo: string; campos: { seccion: string; campo: string; etiqueta: string; opciones: readonly (string | boolean)[] }[] };

function gruposPara(catalogo: CatalogoPistas): Grupo[] {
  return [
    { titulo: "Rasgos físicos", campos: [
      { seccion: "fisico", campo: "altura", etiqueta: "Altura", opciones: catalogo.fisico.altura },
      { seccion: "fisico", campo: "complexion", etiqueta: "Complexión", opciones: catalogo.fisico.complexion },
      { seccion: "fisico", campo: "cabello", etiqueta: "Cabello", opciones: catalogo.fisico.cabello },
      { seccion: "fisico", campo: "lentes", etiqueta: "Lentes", opciones: ["Sí", "No"] },
      { seccion: "fisico", campo: "barba", etiqueta: "Barba", opciones: catalogo.fisico.barba },
    ] },
    { titulo: "Personalidad", campos: [
      { seccion: "personalidad", campo: "social", etiqueta: "Social", opciones: catalogo.personalidad.social },
      { seccion: "personalidad", campo: "humor", etiqueta: "Humor", opciones: catalogo.personalidad.humor },
      { seccion: "personalidad", campo: "puntualidad", etiqueta: "Puntualidad", opciones: catalogo.personalidad.puntualidad },
      { seccion: "personalidad", campo: "energia", etiqueta: "Energía", opciones: catalogo.personalidad.energia },
    ] },
    { titulo: "Gustos", campos: [
      { seccion: "gustos", campo: "comida", etiqueta: "Comida", opciones: catalogo.gustos.comida },
      { seccion: "gustos", campo: "musica", etiqueta: "Música", opciones: catalogo.gustos.musica },
      { seccion: "gustos", campo: "hobby", etiqueta: "Hobby", opciones: catalogo.gustos.hobby },
      { seccion: "gustos", campo: "lugar", etiqueta: "Lugar favorito", opciones: catalogo.gustos.lugar },
    ] },
  ];
}

function aValores(pistas: Pistas | null): Record<string, string> {
  if (!pistas) return {};
  const plano = { ...pistas.fisico, ...pistas.personalidad, ...pistas.gustos, datoCurioso: pistas.datoCurioso } as Record<string, unknown>;
  return Object.fromEntries(Object.entries(plano).map(([campo, valor]) => [campo,
    campo === "lentes" ? (valor ? "Sí" : "No") : aOpciones(valor as string | string[] | undefined).join(", "),
  ]));
}

function separarOpciones(valor: string) {
  return valor.split(",").map((opcion) => opcion.trim()).filter(Boolean);
}

function camposFaltantes(valores: Record<string, string>, catalogo: CatalogoPistas): string[] {
  const nombres = new Map(gruposPara(catalogo).flatMap((grupo) => grupo.campos.map(({ campo, etiqueta }) => [campo, etiqueta] as const)));
  nombres.set("datoCurioso", "Dato curioso");
  return [...nombres].filter(([campo]) => !valores[campo]?.trim()).map(([, etiqueta]) => etiqueta);
}

function aPistas(valores: Record<string, string>, catalogo: CatalogoPistas): Pistas | null {
  if (camposFaltantes(valores, catalogo).length) return null;
  const resultado = crearEsquemaPistas(catalogo).safeParse({
    fisico: {
      altura: separarOpciones(valores.altura ?? ""), complexion: separarOpciones(valores.complexion ?? ""),
      cabello: separarOpciones(valores.cabello ?? ""), lentes: valores.lentes === "Sí", barba: separarOpciones(valores.barba ?? ""),
    },
    personalidad: {
      social: separarOpciones(valores.social ?? ""), humor: separarOpciones(valores.humor ?? ""),
      puntualidad: separarOpciones(valores.puntualidad ?? ""), energia: separarOpciones(valores.energia ?? ""),
    },
    gustos: {
      comida: separarOpciones(valores.comida ?? ""), musica: separarOpciones(valores.musica ?? ""),
      hobby: separarOpciones(valores.hobby ?? ""), lugar: separarOpciones(valores.lugar ?? ""),
    },
    datoCurioso: separarOpciones(valores.datoCurioso ?? ""),
  });
  return resultado.success ? resultado.data : null;
}

/** Consulta y corrige las 14 pistas de cada familiar sin salir del panel. */
export function PanelPistasAdmin({ alGuardar }: { alGuardar?: () => void }) {
  const [personas, cambiarPersonas] = useState<PersonaPistas[] | null>(null);
  const [seleccion, cambiarSeleccion] = useState("");
  const [valores, cambiarValores] = useState<Record<string, string>>({});
  const [cargando, cambiarCarga] = useState(true);
  const [guardando, cambiarGuardando] = useState(false);
  const [guardado, cambiarGuardado] = useState(false);
  const [error, cambiarError] = useState("");
  const [catalogo, cambiarCatalogo] = useState<CatalogoPistas>(CATALOGO_POR_DEFECTO);

  useEffect(() => {
    void pedir<CatalogoPistas>("/api/catalogo").then(cambiarCatalogo).catch(() => undefined);
  }, []);

  async function cargar() {
    cambiarCarga(true);
    cambiarError("");
    let guardada: string | null = null;
    try { guardada = localStorage.getItem(CLAVE_SELECCION); } catch { /* Sin preferencia previa. */ }
    try {
      const datos = await pedir<PersonaPistas[]>("/api/admin/pistas");
      cambiarPersonas(datos);
      const inicial = guardada && datos.some((p) => p.id === guardada) ? guardada : datos[0]?.id ?? "";
      cambiarSeleccion(inicial);
      cambiarValores(aValores(datos.find((p) => p.id === inicial)?.pistas ?? null));
    } catch (fallo) {
      cambiarError(fallo instanceof ErrorParticipante ? fallo.message : "No pudimos cargar las pistas.");
    } finally {
      cambiarCarga(false);
    }
  }

  useEffect(() => { void cargar(); }, []);

  const persona = useMemo(() => personas?.find((p) => p.id === seleccion) ?? null, [personas, seleccion]);
  const grupos = gruposPara(catalogo);

  function elegir(id: string) {
    cambiarSeleccion(id);
    try { localStorage.setItem(CLAVE_SELECCION, id); } catch { /* Solo se pierde la preferencia. */ }
    cambiarGuardado(false);
    cambiarError("");
    cambiarValores(aValores(personas?.find((p) => p.id === id)?.pistas ?? null));
  }

  function editar(campo: string, valor: string) {
    cambiarValores((anteriores) => ({ ...anteriores, [campo]: valor }));
    cambiarGuardado(false);
    cambiarError("");
  }

  async function guardar() {
    if (guardando || !persona) return;
    const pistas = aPistas(valores, catalogo);
    if (!pistas) {
      const faltantes = camposFaltantes(valores, catalogo);
      cambiarError(faltantes.length ? `Faltan: ${faltantes.join(", ")}.` : "Revisa las pistas antes de guardar.");
      toast.error("Faltan pistas por corregir.");
      return;
    }
    cambiarGuardando(true);
    cambiarError("");
    try {
      await pedir("/api/admin/pistas", conJSON("POST", { participanteId: persona.id, pistas }));
      cambiarPersonas((anteriores) => anteriores?.map((p) => p.id === persona.id ? { ...p, pistas } : p) ?? anteriores);
      cambiarGuardado(true);
      toast.success(`Pistas de ${persona.nombre} actualizadas.`);
      alGuardar?.();
    } catch (fallo) {
      const mensaje = fallo instanceof ErrorParticipante ? fallo.message : "No pudimos guardar la corrección.";
      cambiarError(mensaje);
      toast.error(mensaje);
    } finally {
      cambiarGuardando(false);
    }
  }

  if (cargando) return <section className="panel-participante admin-pistas" role="status"><Cargador etiqueta="Cargando pistas" /></section>;

  return <section className="panel-participante admin-pistas" aria-labelledby="titulo-pistas-admin">
    <div className="admin-tabla-cabecera">
      <div className="titulo-participante">
        <h2 id="titulo-pistas-admin">Corregir pistas</h2>
        <p>Aparecen las 14 características de cada familiar. Puedes rectificarlas y guardarlas.</p>
      </div>
      <Boton variante="fantasma" icono={RefreshCw} cargando={cargando} onClick={() => void cargar()}>Recargar</Boton>
    </div>

    {error && !personas ? <div className="admin-vacio" role="alert">
      <p>{error}</p><Boton variante="fantasma" icono={RefreshCw} onClick={() => void cargar()}>Reintentar</Boton>
    </div> : !personas?.length ? <p className="admin-vacio">Aún no hay participantes en el evento.</p> : <>
      <label className="admin-pistas-seleccion">
        <span>Participante</span>
        <select value={seleccion} onChange={(evento) => elegir(evento.target.value)} disabled={guardando}>
          {personas.map((p) => <option key={p.id} value={p.id}>{p.nombre}{p.pistas ? " · Completas" : " · Pendientes"}</option>)}
        </select>
      </label>
      {persona && <div className="admin-pistas-persona">
        <AvatarPersona nombre={persona.nombre} fotoUrl={persona.fotoUrl} grande />
        <div><strong>{persona.nombre}</strong><p>{persona.pistas ? "Pistas guardadas" : "Este participante aún no completó sus pistas."}</p></div>
      </div>}
      <div className="admin-pistas-rejilla">
        {grupos.map((grupo) => <fieldset key={grupo.titulo} className="admin-pistas-grupo" disabled={guardando}>
          <legend>{grupo.titulo}</legend>
          {grupo.campos.map(({ campo, etiqueta, opciones }) => <label key={campo} className="admin-pistas-campo">
            <span>{etiqueta} <small className="ayuda-participante">Separar opciones con coma</small></span>
            {campo === "lentes" ? <select value={valores[campo] ?? ""} onChange={(evento) => editar(campo, evento.target.value)}>
              <option value="">Sin definir</option>
              <option value="Sí">Sí</option><option value="No">No</option>
            </select> : <>
              <input type="text" list={`opciones-${campo}`} value={valores[campo] ?? ""}
                placeholder="Ej: rock, pop" onChange={(evento) => editar(campo, evento.target.value)} />
              <datalist id={`opciones-${campo}`}>{opciones.map((opcion) => <option key={String(opcion)} value={String(opcion)} />)}</datalist>
            </>}
          </label>)}
        </fieldset>)}
        <fieldset className="admin-pistas-grupo" disabled={guardando}>
          <legend>Dato curioso</legend>
          <label className="admin-pistas-campo admin-pistas-texto">
            <span>Frases que lo describen <small className="ayuda-participante">Separar opciones con coma</small></span>
            <input type="text" list="opciones-datoCurioso" value={valores.datoCurioso ?? ""}
              placeholder="Ej: Canta en la ducha, siempre lleva café" onChange={(evento) => editar("datoCurioso", evento.target.value)} />
            <datalist id="opciones-datoCurioso">{catalogo.datoCurioso.map((opcion) => <option key={opcion} value={opcion} />)}</datalist>
          </label>
        </fieldset>
      </div>
      {error && <p className="error-participante" role="alert">{error}</p>}
      <div className="acciones-participante admin-pistas-acciones">
        <Boton variante="dorado" icono={guardado ? Check : Save} cargando={guardando} disabled={!persona || guardado} onClick={() => void guardar()}>
          {guardado ? "Corrección guardada" : "Guardar corrección"}
        </Boton>
      </div>
    </>}
  </section>;
}
