"use client";

import { useSyncExternalStore } from "react";
import { EVENTO_MARKETING, lerEscolha, type EscolhaMarketing } from "@/lib/meta/consent";

function assinar(avisar: () => void) {
  window.addEventListener(EVENTO_MARKETING, avisar);
  window.addEventListener("storage", avisar);
  return () => {
    window.removeEventListener(EVENTO_MARKETING, avisar);
    window.removeEventListener("storage", avisar);
  };
}

/** `null` no servidor e na hidratação: ali ainda não se sabe a escolha. */
export function useEscolhaMarketing() {
  return useSyncExternalStore<EscolhaMarketing | null>(assinar, lerEscolha, () => null);
}
