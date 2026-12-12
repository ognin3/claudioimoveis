"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function MobileLeadCTA({
  alvo = "condicoes",
  children,
}: {
  alvo?: string;
  children: React.ReactNode;
}) {
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const formulario = document.getElementById(alvo);
    if (!formulario) return;

    const observador = new IntersectionObserver(
      ([entrada]) => setVisivel(!entrada.isIntersecting),
      { threshold: 0 },
    );
    observador.observe(formulario);
    return () => observador.disconnect();
  }, [alvo]);

  return (
    <div
      inert={!visivel}
      className={cn(
        "fixed inset-x-3 bottom-[max(.75rem,env(safe-area-inset-bottom))] z-30 flex gap-2.5 transition-[opacity,transform] duration-300 lg:hidden",
        visivel
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-20 opacity-0",
      )}
    >
      <a
        href={`#${alvo}`}
        className="bg-ouro-400 text-noite-950 shadow-ouro-950/70 motion-button flex h-14 flex-1 items-center justify-center gap-2 rounded-full px-4 font-sans text-sm font-semibold shadow-xl"
      >
        Consultar condições
        <ArrowRight className="size-4" aria-hidden />
      </a>
      {children}
    </div>
  );
}
