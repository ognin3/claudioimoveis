"use client";

import { useState } from "react";
import Link from "next/link";
import Image, { getImageProps } from "next/image";
import { fotoImovel } from "@/lib/sanity/fotos";
import { ArrowLeft, ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import type { ImagemSanity } from "@/types/imovel";

export type Cena = {
  nome: string;
  slug: string;
  bairro: string;
  foto: ImagemSanity;
};

function numero(n: number) {
  return String(n).padStart(2, "0");
}

export function Vitrine({
  cenas,
  children,
}: {
  cenas: Cena[];
  children: React.ReactNode;
}) {
  const [indice, setIndice] = useState(0);
  const total = cenas.length;
  const atual = cenas[indice] ?? cenas[0];

  function mover(passo: number) {
    setIndice((i) => (i + passo + total) % total);
  }

  return (
    <div
      className="cena"
      role="region"
      aria-label="Empreendimentos em foco"
      aria-roledescription="carrossel"
    >
      <div className="paisagem" aria-hidden>
        {atual && (
          <picture key={atual.foto.url} className="absolute inset-0">
            <source
              media="(max-width: 480px)"
              sizes="480px"
              srcSet={
                getImageProps({
                  src: fotoImovel(atual.foto.url, "celular"),
                  alt: "",
                  fill: true,
                  sizes: "480px",
                  quality: 80,
                }).props.srcSet
              }
            />
            <Image
              src={fotoImovel(atual.foto.url, "vitrine")}
              alt=""
              fill
              sizes="(max-width: 840px) 840px, 100vw"
              loading="eager"
              fetchPriority="high"
              quality={80}
              className="object-cover"
            />
          </picture>
        )}
      </div>
      {children}
      {atual && (
        <div className="navegacao-cenas">
          {total > 1 && (
            <div className="flex items-center gap-2 sm:gap-3">
              <span
                className="contador mr-3 hidden items-center gap-3 text-xs font-semibold text-white tabular-nums sm:flex"
                aria-hidden
              >
                {numero(indice + 1)}
                <span className="h-px w-20 bg-white/35">
                  <span
                    className="bg-ouro-300 block size-full origin-left transition-transform duration-500"
                    style={{ transform: `scaleX(${(indice + 1) / total})` }}
                  />
                </span>
                <span className="text-white/75">{numero(total)}</span>
              </span>
              <button
                type="button"
                aria-label="Empreendimento anterior"
                onClick={() => mover(-1)}
                className="controle-foto"
              >
                <ArrowLeft aria-hidden />
              </button>
              <button
                type="button"
                aria-label="Próximo empreendimento"
                onClick={() => mover(1)}
                className="controle-foto"
              >
                <ArrowRight aria-hidden />
              </button>
            </div>
          )}
          <div className="legenda min-w-0" aria-live="polite" aria-atomic>
            <span className="sr-only">
              {indice + 1} de {total}
            </span>
            <Link
              prefetch={false}
              href={`/imovel/${atual.slug}`}
              className="group flex items-center justify-end gap-2 text-right text-xs text-white drop-shadow-[0_1px_3px_black] sm:text-sm"
            >
              <span className="min-w-0">
                <span className="line-clamp-2 font-semibold text-pretty underline-offset-4 group-hover:underline">
                  {atual.nome}
                </span>
                <span className="text-noite-100 mt-1 flex items-center justify-end gap-1 text-xs">
                  <MapPin aria-hidden className="text-ouro-300 size-3.5" />
                  {atual.bairro}, RJ
                </span>
              </span>
              <ArrowUpRight
                className="text-ouro-300 size-5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden
              />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
