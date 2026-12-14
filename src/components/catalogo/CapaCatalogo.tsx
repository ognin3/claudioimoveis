"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Building2 } from "lucide-react";
import { Panorama } from "@/components/ui/Panorama";
import type { CardImovel } from "@/types/imovel";

export function CapaCatalogo({
  cenas,
  salvos,
}: {
  cenas: CardImovel[];
  salvos: boolean;
}) {
  const [indice, escolher] = useState(0);
  const posicao = indice < cenas.length ? indice : 0;
  const cena = cenas[posicao];
  const numero = (n: number) => String(n).padStart(2, "0");

  return (
    <header
      className="capa-interna vitrine-catalogo"
      aria-label="Catálogo de imóveis"
      data-alternada={indice > 0 || undefined}
    >
      <Panorama key={cena?.id} foto={cena?.capa.url} prioridade />
      <div className="container-site cena-catalogo">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <Building2 size={15} aria-hidden /> Apartamentos à venda
          </p>
          <h1 className="titulo-interno">
            {salvos ? (
              <>
                Meus <em>favoritos</em>
              </>
            ) : (
              <>
                Imóveis no <em>Rio e região</em>
              </>
            )}
          </h1>
        </div>
        {cena && (
          <div className="escolha-cena">
            <Link href={`/imovel/${cena.slug}`} prefetch={false} aria-live="polite">
              <span>
                <small>{cena.regiao.nome}</small>
                {cena.nome}
              </span>
              <ArrowUpRight size={19} aria-hidden />
            </Link>
            {cenas.length > 1 && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Destaque anterior"
                  className="controle-foto"
                  onClick={() => escolher((posicao + cenas.length - 1) % cenas.length)}
                >
                  <ArrowLeft aria-hidden />
                </button>
                <span className="text-xs font-semibold tabular-nums" aria-hidden>
                  {numero(posicao + 1)} / {numero(cenas.length)}
                </span>
                <button
                  type="button"
                  aria-label="Próximo destaque"
                  className="controle-foto"
                  onClick={() => escolher((posicao + 1) % cenas.length)}
                >
                  <ArrowRight aria-hidden />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
