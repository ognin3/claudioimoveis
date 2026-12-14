"use client";

import { useState } from "react";
import { Images, Maximize2 } from "lucide-react";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { fotoImovel } from "@/lib/sanity/fotos";
import { FotoAmpliada } from "./FotoAmpliada";
import { Carousel } from "@/components/ui/Carousel";
import { Modal } from "@/components/ui/Modal";
import type { ImagemSanity } from "@/types/imovel";

/**
 * Galeria do imovel: carrossel no topo, com lightbox ao clicar.
 * A primeira imagem e o LCP da pagina — por isso prioridade alta nela e so nela.
 */
export function GaleriaImovel({
  capa,
  galeria,
  nome,
}: {
  capa: ImagemSanity;
  galeria: ImagemSanity[];
  nome: string;
}) {
  // Algumas construtoras entregam a "capa" como banner 1440x500. Ela funciona
  // em mídia, mas fica estourada dentro de uma galeria 16:10. Nesses casos a
  // primeira foto horizontal da galeria assume a abertura, e o banner continua
  // disponível no fim da sequência.
  const capaPanoramica = (capa.aspecto ?? 0) > 2.1;
  const imagens = (capaPanoramica ? [...galeria, capa] : [capa, ...galeria]).filter(
    (imagem, indice, lista) =>
      lista.findIndex((candidata) => candidata.url === imagem.url) === indice,
  );
  const [ampliada, setAmpliada] = useState<number | null>(null);

  const miniaturas = imagens.map((img) => img.lqip);
  const mosaico = imagens.length >= 3;

  return (
    <>
      <div
        className={cn(
          "overflow-hidden rounded-2xl",
          mosaico && "md:grid md:grid-cols-[2fr_1fr] md:gap-2",
        )}
      >
        <Carousel
          rotuloAcessivel={`Fotos do ${nome}`}
          className="min-w-0"
          miniaturas={miniaturas}
        >
          {imagens.map((img, i) => (
            <button
              key={img.url}
              type="button"
              onClick={() => setAmpliada(i)}
              aria-label={`Ampliar imagem ${i + 1} de ${imagens.length}`}
              className={cn(
                "group relative block aspect-[5/4] w-full cursor-zoom-in overflow-hidden sm:aspect-[16/10]",
                mosaico ? "md:aspect-[1.78]" : "md:aspect-[2.35]",
              )}
            >
              <Image
                src={fotoImovel(img.url, "galeria")}
                alt={img.alt ?? `${nome}, imagem ${i + 1}`}
                fill
                sizes={
                  mosaico
                    ? "(min-width: 1456px) 848px, (min-width: 768px) 61vw, (min-width: 640px) 92vw, calc(100vw - 40px)"
                    : "(min-width: 1456px) 1280px, 95vw"
                }
                quality={80}
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : undefined}
                placeholder={img.lqip ? "blur" : "empty"}
                blurDataURL={img.lqip ?? undefined}
                className="motion-gallery-image object-cover"
              />
              <Maximize2
                className="absolute top-4 right-4 size-9 rounded-full bg-black/65 p-2.5 text-white"
                aria-hidden
              />
            </button>
          ))}
        </Carousel>
        {mosaico && (
          <div className="hidden grid-rows-2 gap-2 md:grid">
            {imagens.slice(1, 3).map((img, i) => (
              <button
                key={img.url}
                type="button"
                onClick={() => setAmpliada(i + 1)}
                aria-label={
                  i === 1 ? `Ver ${imagens.length} fotos` : "Ampliar segunda foto"
                }
                className="group relative cursor-zoom-in overflow-hidden focus-visible:-outline-offset-4"
              >
                <Image
                  src={fotoImovel(img.url, "miniatura")}
                  alt={img.alt ?? ""}
                  fill
                  sizes="(min-width: 1456px) and (min-resolution: 1.5dppx) 424px, (min-width: 768px) and (min-resolution: 1.5dppx) 30vw, (min-width: 768px) 640px, 1px"
                  quality={86}
                  className="motion-gallery-image object-cover"
                />
                {i === 1 && (
                  <span className="bg-noite-950/85 absolute right-4 bottom-4 flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white backdrop-blur">
                    <Images className="size-4" aria-hidden /> Ver {imagens.length} fotos
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={ampliada !== null}
        onOpenChange={(aberto) => {
          if (!aberto) setAmpliada(null);
        }}
        titulo={`${nome}, galeria de fotos`}
        tituloOculto
        className="max-w-6xl"
      >
        {ampliada !== null && (
          <Carousel
            rotuloAcessivel={`Fotos ampliadas de ${nome}`}
            inicial={ampliada}
            vizinhos={0}
            atalhos={imagens.map((foto) => (
              <Image
                key={foto.url}
                fill
                src={fotoImovel(foto.url, "miniatura")}
                sizes="84px"
                quality={75}
                alt=""
                className="object-cover"
              />
            ))}
            miniaturas={miniaturas}
            focar
          >
            {imagens.map((img, i) => (
              <FotoAmpliada
                key={img.url}
                imagem={img}
                alt={img.alt ?? `${nome}, imagem ${i + 1}`}
              />
            ))}
          </Carousel>
        )}
      </Modal>
    </>
  );
}
