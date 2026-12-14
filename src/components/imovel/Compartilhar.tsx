"use client";

import { Check, Share2 } from "lucide-react";
import { useState } from "react";

export function Compartilhar({ nome }: { nome: string }) {
  const [copiado, confirmar] = useState(false);
  async function compartilhar() {
    const url = location.origin + location.pathname;
    if (navigator.share) {
      try {
        await navigator.share({ title: nome, url });
        return;
      } catch (erro) {
        if (erro instanceof Error && erro.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      confirmar(true);
      setTimeout(() => confirmar(false), 2400);
    } catch {
      window.prompt("Copie o link deste imóvel", url);
    }
  }
  return (
    <button
      type="button"
      aria-label="Compartilhar imóvel"
      onClick={compartilhar}
      title="Compartilhar imóvel"
      className="motion-button hover:text-ouro-300 relative grid size-11 place-items-center rounded-full border border-white/25"
    >
      {copiado ? <Check size={19} aria-hidden /> : <Share2 size={18} aria-hidden />}
      <span
        role="status"
        className="absolute top-full right-0 z-10 mt-2 rounded-lg bg-white px-3 py-2 text-sm whitespace-nowrap text-black empty:hidden"
      >
        {copiado && "Link copiado"}
      </span>
    </button>
  );
}
