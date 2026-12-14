"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { fotoImovel } from "@/lib/sanity/fotos";
import type { CardImovel } from "@/types/imovel";

export function FotosCartao({ imovel, sizes }: { imovel: CardImovel; sizes: string }) {
  const [atual, trocar] = useState(0);
  const fotos = [
    ...new Set([
      imovel.capa.url,
      ...(imovel.amostras ?? []).map((f) => f.url).filter(Boolean),
    ]),
  ].slice(0, 3);
  if (fotos.length < 2) return null;
  return (
    <>
      {atual > 0 && (
        <Image
          key={fotos[atual]}
          src={fotoImovel(fotos[atual], "cartao")}
          alt=""
          fill
          sizes={sizes}
          quality={86}
          loading="eager"
          className="foto-alternativa object-cover"
        />
      )}
      <div className="passar-fotos">
        <button
          type="button"
          onClick={() => trocar((atual + fotos.length - 1) % fotos.length)}
          aria-label={`Foto anterior de ${imovel.nome}`}
        >
          <ChevronLeft aria-hidden size={20} />
        </button>
        <button
          type="button"
          onClick={() => trocar((atual + 1) % fotos.length)}
          aria-label={`Próxima foto de ${imovel.nome}`}
        >
          <ChevronRight aria-hidden size={20} />
        </button>
      </div>
      <span className="pontos-fotos" aria-live="polite">
        <span className="sr-only">
          Prévia {atual + 1} de {fotos.length}
        </span>
        {fotos.map((foto, i) => (
          <i key={foto} data-atual={atual === i || undefined} />
        ))}
      </span>
    </>
  );
}
