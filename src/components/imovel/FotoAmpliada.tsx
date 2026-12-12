"use client";

import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import { ZoomIn, ZoomOut } from "lucide-react";
import { fotoImovel, fotoZoom } from "@/lib/sanity/fotos";
import type { ImagemSanity } from "@/types/imovel";

export function FotoAmpliada({ imagem, alt }: { imagem: ImagemSanity; alt: string }) {
  const [zoom, setZoom] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const arrasto = useRef<{ x: number; y: number } | null>(null);
  const aspecto = imagem.aspecto || 1.6;
  const Icone = zoom ? ZoomOut : ZoomIn;

  const centralizar = useCallback(
    (quadro: HTMLDivElement | null) => {
      const painel = quadro?.parentElement;
      if (!painel || !quadro || !zoom) return;
      // O quadro pode crescer depois da montagem, inclusive ao girar o celular.
      const observador = new ResizeObserver(() => {
        painel.scrollLeft = (painel.scrollWidth - painel.clientWidth) / 2;
        painel.scrollTop = (painel.scrollHeight - painel.clientHeight) / 2;
      });
      observador.observe(quadro);
      return () => observador.disconnect();
    },
    [zoom],
  );

  return (
    <div className="bg-noite-950 relative h-[min(82dvh,54rem)]">
      <button
        type="button"
        aria-label={zoom ? "Reduzir zoom para 1×" : "Aumentar zoom para 2×"}
        onClick={() => setZoom(!zoom)}
        className="absolute top-4 left-4 z-10 flex h-11 items-center gap-1.5 rounded-full bg-black/70 px-3 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-black"
      >
        <Icone className="size-5" aria-hidden />
        {zoom ? "1×" : "2×"}
      </button>
      <div
        tabIndex={zoom ? 0 : undefined}
        className={
          zoom
            ? "flex size-full cursor-grab [scrollbar-width:thin] overflow-auto overscroll-contain active:cursor-grabbing"
            : "flex size-full"
        }
        onKeyDown={(e) => {
          if (zoom && e.key.startsWith("Arrow")) e.stopPropagation();
        }}
        onPointerDown={(e) => {
          if (!zoom || e.pointerType !== "mouse" || e.button !== 0) return;
          const painel = e.currentTarget;
          painel.setPointerCapture(e.pointerId);
          arrasto.current = {
            x: e.clientX + painel.scrollLeft,
            y: e.clientY + painel.scrollTop,
          };
        }}
        onPointerMove={(e) => {
          if (!arrasto.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          e.currentTarget.scrollLeft = arrasto.current.x - e.clientX;
          e.currentTarget.scrollTop = arrasto.current.y - e.clientY;
        }}
        onLostPointerCapture={() => {
          arrasto.current = null;
        }}
      >
        {/* 2× o retângulo real do object-contain, sem ampliar as margens pretas. */}
        <div
          ref={centralizar}
          className="relative m-auto size-full shrink-0"
          style={
            zoom
              ? {
                  width: `min(200%, ${164 * aspecto}dvh, ${108 * aspecto}rem)`,
                  height: "auto",
                  aspectRatio: aspecto,
                }
              : undefined
          }
        >
          <Image
            src={fotoImovel(imagem.url, "galeria")}
            alt={alt}
            fill
            draggable={false}
            sizes="(min-width: 1184px) 1152px, calc(100vw - 32px)"
            quality={80}
            loading="eager"
            className="pointer-events-none object-contain select-none"
          />
          {/* Enquanto o CDN responde, ou se houver uma falha, a foto base continua visível. */}
          {zoom && !falhou && (
            <Image
              src={fotoZoom(imagem.url)}
              alt=""
              fill
              unoptimized
              loading="eager"
              draggable={false}
              onError={() => setFalhou(true)}
              className="pointer-events-none object-contain select-none"
            />
          )}
        </div>
      </div>
    </div>
  );
}
