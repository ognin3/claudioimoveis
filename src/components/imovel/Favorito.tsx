"use client";

import { useMemo, useSyncExternalStore } from "react";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";

const chave = "claudio:favoritos";
let memoria: string | undefined;

function ler() {
  if (memoria !== undefined) return memoria;
  try {
    return localStorage.getItem(chave) ?? "";
  } catch {
    return "";
  }
}

function assinar(atualizar: () => void) {
  window.addEventListener("storage", atualizar);
  window.addEventListener(chave, atualizar);
  return () => {
    window.removeEventListener("storage", atualizar);
    window.removeEventListener(chave, atualizar);
  };
}

// Apenas slugs públicos. O snapshot inicial é igual no servidor e na hidratação.
export function useFavoritos() {
  const valor = useSyncExternalStore(assinar, ler, () => "");
  return useMemo(() => new Set(valor.split(",").filter(Boolean)), [valor]);
}

function alternar(slug: string) {
  const lista = new Set(ler().split(",").filter(Boolean));
  if (!lista.delete(slug)) lista.add(slug);
  const valor = [...lista].join(",");
  try {
    localStorage.setItem(chave, valor);
    memoria = undefined;
  } catch {
    // Navegadores com armazenamento bloqueado ainda permitem uma seleção nesta aba.
    memoria = valor;
  }
  window.dispatchEvent(new Event(chave));
}

export function Favorito({
  slug,
  nome,
  className,
}: {
  slug: string;
  nome: string;
  className?: string;
}) {
  const salvo = useFavoritos().has(slug);
  return (
    <button
      type="button"
      className={cn(
        "motion-button bg-noite-950/65 hover:bg-noite-950 hover:text-ouro-300 grid size-11 shrink-0 place-items-center rounded-full border border-white/25 text-white backdrop-blur-md",
        salvo && "bg-noite-950 text-ouro-400",
        className,
      )}
      aria-label={`Favorito · ${nome}`}
      aria-pressed={salvo}
      title={salvo ? "Remover dos favoritos" : "Salvar nos favoritos"}
      onClick={() => alternar(slug)}
    >
      <Heart
        className="size-[1.2rem]"
        strokeWidth={1.65}
        fill={salvo ? "currentColor" : "none"}
        aria-hidden
      />
    </button>
  );
}
