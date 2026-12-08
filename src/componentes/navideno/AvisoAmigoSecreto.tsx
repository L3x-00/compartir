"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowRight, PartyPopper, Sparkles } from "lucide-react";
import { usarConfeti } from "@/hooks/usarConfeti";
import { usarReducirMovimiento } from "@/hooks/usarReducirMovimiento";

/** Celebra en Mi panel que la persona ya eligió a su amigo secreto. */
export function AvisoAmigoSecreto({ participanteId, conRegalo }: { participanteId: string; conRegalo: boolean }) {
  const { lanzarConfeti } = usarConfeti();
  const reducido = usarReducirMovimiento();
  const celebrado = useRef(false);

  useEffect(() => {
    if (celebrado.current) return;
    celebrado.current = true;
    // El confeti se lanza una sola vez por sesión del navegador para no repetirlo en cada visita.
    try {
      const clave = `cn:felicitacion:${participanteId}`;
      if (sessionStorage.getItem(clave)) return;
      sessionStorage.setItem(clave, "1");
    } catch { /* Si el navegador bloquea el almacenamiento, se celebra igual. */ }
    const reloj = window.setTimeout(() => void lanzarConfeti({ particleCount: 55 }), reducido ? 0 : 420);
    return () => window.clearTimeout(reloj);
  }, [lanzarConfeti, participanteId, reducido]);

  return <section className="aviso-amigo" role="status" aria-live="polite">
    <span className="aviso-amigo-icono" aria-hidden="true">
      <Sparkles className="aviso-amigo-destello" size={18} />
      <PartyPopper size={30} />
    </span>
    <div className="aviso-amigo-texto">
      <h2>¡Felicitaciones, ya tienes tu amigo secreto!</h2>
      <p>{conRegalo ? "Ya elegiste su regalo. Solo falta la gran celebración." : "Ahora elige su regalo para completar la sorpresa."}</p>
    </div>
    {!conRegalo && <Link className="boton boton-dorado" href="/participar/regalar">
      Elegir regalo <ArrowRight size={16} aria-hidden="true" />
    </Link>}
  </section>;
}
