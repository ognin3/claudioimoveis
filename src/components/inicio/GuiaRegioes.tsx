"use client";

import Image from "next/image";
import Link from "next/link";
import type { Route } from "next";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import { FotoProxima } from "@/components/imovel/FotoProxima";
import { fotoImovel } from "@/lib/sanity/fotos";
import { useMovimentoAtivado } from "./Movimento";

type Lugar = {
  slug: string;
  nome: string;
  empreendimento: string;
  foto: string;
  total: number;
};

export function GuiaRegioes({ lugares }: { lugares: Lugar[] }) {
  const animar = useMovimentoAtivado();
  const [atual, selecionar] = useState(0);
  const faixa = useRef<HTMLDivElement>(null);

  // Na entrada por link direto, a altura do trilho muda após a hidratação.
  // Reposicione uma única vez, sem capturar a rolagem posterior do visitante.
  useEffect(() => {
    if (window.location.hash !== "#regioes") return;
    const quadro = requestAnimationFrame(() => {
      if (window.location.hash === "#regioes") {
        document.getElementById("regioes")?.scrollIntoView({ behavior: "instant" });
      }
    });
    return () => cancelAnimationFrame(quadro);
  }, []);

  function mover(delta: number) {
    const proximo = (atual + delta + lugares.length) % lugares.length;
    selecionar(proximo);
    const lista = faixa.current!;
    if (lista.scrollWidth > lista.clientWidth) {
      const alvo = lista.children[proximo] as HTMLElement;
      lista.scrollTo({
        left: alvo.offsetLeft - (lista.clientWidth - alvo.offsetWidth) / 2,
        behavior: animar ? "smooth" : "auto",
      });
    }
  }

  return (
    <section
      id="regioes"
      className="guia"
      aria-labelledby="titulo-regioes"
      data-animar={animar || undefined}
    >
      <div className="cabecalho-secao container-site">
        <div>
          <p className="eyebrow">Guia de regiões</p>
          <h2 id="titulo-regioes">
            Onde você quer <em>morar?</em>
          </h2>
        </div>
        {lugares.length > 1 && (
          <div className="flex gap-2">
            <button
              type="button"
              className="controle-foto"
              aria-label="Região anterior"
              onClick={() => mover(-1)}
            >
              <ArrowLeft aria-hidden />
            </button>
            <button
              type="button"
              className="controle-foto"
              aria-label="Próxima região"
              onClick={() => mover(1)}
            >
              <ArrowRight aria-hidden />
            </button>
          </div>
        )}
      </div>
      <div
        className="lugares"
        ref={faixa}
        onScroll={(e) => {
          const lista = e.currentTarget;
          const meio = lista.scrollLeft + lista.clientWidth / 2;
          const indice = Array.from(lista.children).findIndex((item) => {
            const painel = item as HTMLElement;
            return (
              painel.offsetLeft <= meio && meio < painel.offsetLeft + painel.offsetWidth
            );
          });
          if (indice >= 0) selecionar(indice);
        }}
      >
        {lugares.map((lugar, i) => (
          <Link
            key={lugar.slug}
            href={`/imoveis/${lugar.slug}` as Route}
            prefetch={false}
            className="lugar"
            data-aberto={atual === i || undefined}
            onPointerEnter={(e) => {
              if (
                e.pointerType === "mouse" &&
                window.matchMedia("(min-width: 60rem)").matches
              )
                selecionar(i);
            }}
            onFocus={() => selecionar(i)}
          >
            <span className="vista">
              <FotoProxima>
                <Image
                  src={fotoImovel(lugar.foto, "galeria")}
                  alt=""
                  fill
                  sizes="(min-width: 1500px) 710px, (min-width: 960px) 48vw, 84vw"
                  quality={80}
                  className="object-cover"
                />
              </FotoProxima>
            </span>
            <span className="numero-lugar" aria-hidden>
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="nome-vertical" aria-hidden>
              {lugar.nome}
            </span>
            <span className="legenda-lugar">
              <span className="flex items-center gap-1.5 text-sm font-bold">
                <MapPin size={16} aria-hidden />
                {lugar.total} {lugar.total === 1 ? "imóvel" : "imóveis"}
              </span>
              <span className="nome-lugar">{lugar.nome}</span>
              <span className="text-sm text-white/85">{lugar.empreendimento}</span>
            </span>
            <ArrowUpRight className="seta-lugar" aria-hidden />
          </Link>
        ))}
      </div>
      <div className="container-site mt-6 flex items-center justify-between">
        <span aria-live="polite" className="text-noite-300 text-sm tabular-nums">
          {String(atual + 1).padStart(2, "0")} / {String(lugares.length).padStart(2, "0")}
          <span className="sr-only"> {lugares[atual].nome}</span>
        </span>
        <Link href="/imoveis" className="link-seta">
          Ver todas as regiões <ArrowRight aria-hidden />
        </Link>
      </div>
    </section>
  );
}
