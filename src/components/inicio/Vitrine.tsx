"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image, { getImageProps } from "next/image";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Search } from "lucide-react";
import { fotoImovel } from "@/lib/sanity/fotos";
import { ControleMovimento, useMovimentoAtivado } from "./Movimento";
import { SeloRio } from "./SeloRio";
import type { ImagemSanity } from "@/types/imovel";

export type Cena = {
  nome: string;
  slug: string;
  bairro: string;
  foto: ImagemSanity;
};

const numero = (n: number) => String(n).padStart(2, "0");
const limitar = (n: number) => Math.max(0, Math.min(1, n));

// O recorte vertical é entregue pelo próprio CDN, inclusive nas trocas de cena.
function Fundo({ cena, inicial }: { cena: Cena; inicial: boolean }) {
  const { foto } = cena;
  return (
    <picture className="quadro">
      <source
        media="(max-width: 480px)"
        sizes="480px"
        srcSet={
          getImageProps({
            src: fotoImovel(foto.url, "celular"),
            alt: "",
            fill: true,
            sizes: "480px",
            quality: 80,
          }).props.srcSet
        }
      />
      <Image
        src={fotoImovel(foto.url, "vitrine")}
        alt=""
        fill
        sizes="(max-width: 840px) 840px, 100vw"
        loading="eager"
        fetchPriority={inicial ? "high" : "auto"}
        quality={80}
        className="object-cover"
      />
    </picture>
  );
}

function TituloCena({ cena }: { cena: Cena }) {
  const linhas =
    cena.slug === "saudosa-praca-onze-residencial"
      ? ["Praça", "Onze."]
      : cena.slug === "alto-sao-cristovao"
        ? ["São", "Cristóvão."]
        : ["Em", cena.bairro];
  return (
    <div className="titulo-cena" aria-hidden>
      <span className="eyebrow">{cena.nome}</span>
      <span>{linhas[0]}</span>
      <em>{linhas[1]}</em>
    </div>
  );
}

export function Vitrine({
  cenas,
  children,
}: {
  cenas: Cena[];
  children: React.ReactNode;
}) {
  const animar = useMovimentoAtivado();
  const abertura = useRef<HTMLElement>(null);
  const percurso = useRef<HTMLDivElement>(null);
  const [indice, setIndice] = useState(0);
  const [iniciou, setIniciou] = useState(false);
  const total = cenas.length;
  const atual = cenas[indice] ?? cenas[0];

  useEffect(() => {
    const raiz = abertura.current!;
    const espaco = percurso.current!;
    let ultimo = -1;
    let emCurso = false;
    // A distância é dada pelo próprio layout. Sem movimento ou com apenas
    // uma foto ela é zero e as setas funcionam como carrossel convencional.
    function sincronizar() {
      const altura = espaco.offsetHeight;
      if (!altura) {
        raiz.style.removeProperty("--passo");
        ultimo = -1;
        return;
      }
      const posicao = limitar(-raiz.getBoundingClientRect().top / altura) * (total - 1);
      if (posicao === ultimo) return;
      if (!emCurso && posicao > 0) {
        setIniciou(true);
        emCurso = true;
      }
      const ativa = Math.round(posicao);
      if (ativa !== Math.round(ultimo)) setIndice(ativa);
      raiz.style.setProperty("--passo", posicao.toFixed(5));
      ultimo = posicao;
    }
    const tamanho = new ResizeObserver(sincronizar);
    tamanho.observe(espaco);
    sincronizar();
    window.addEventListener("scroll", sincronizar, { passive: true });
    return () => {
      tamanho.disconnect();
      window.removeEventListener("scroll", sincronizar);
    };
  }, [total]);

  function mover(delta: number) {
    const proxima = (indice + delta + total) % total;
    const altura = percurso.current!.offsetHeight;
    if (!altura) {
      setIndice(proxima);
      return;
    }
    const inicio = abertura.current!.getBoundingClientRect().top + window.scrollY;
    setIniciou(true);
    window.scrollTo({
      top: inicio + (proxima / (total - 1)) * altura,
      behavior: "smooth",
    });
  }

  return (
    <section
      ref={abertura}
      className="abertura relative isolate -mt-20"
      data-cenas={total}
      data-animar={animar || undefined}
      style={{ "--manual": indice } as React.CSSProperties}
    >
      <div className="tela">
        <div className="container-site palco">
          <div
            className="cena"
            role="region"
            aria-label="Empreendimentos em foco"
            aria-roledescription="carrossel"
          >
            <div className="paisagem" aria-hidden>
              {cenas.map((cena, i) =>
                i === 0 || iniciou || i <= indice ? (
                  <Fundo key={cena.slug} cena={cena} inicial={i === 0} />
                ) : null,
              )}
            </div>
            <div className="letreiros">
              <div className="manchete">
                <p className="eyebrow">Minha Casa Minha Vida</p>
                <h1 className="titulo-capa">
                  <span>Seu lugar no</span>{" "}
                  <em>
                    Rio<span>.</span>
                  </em>
                </h1>
                <p className="resumo">
                  Apartamentos na planta e prontos para morar no Rio, em Niterói, São
                  Gonçalo e na Baixada.
                </p>
              </div>
              {cenas.slice(1).map((cena) => (
                <TituloCena cena={cena} key={cena.slug} />
              ))}
            </div>
            <SeloRio />
            {atual && (
              <div className="navegacao-cenas">
                <div className="legenda min-w-0" aria-live="polite" aria-atomic>
                  <span className="sr-only">
                    {indice + 1} de {total}
                  </span>
                  <Link prefetch={false} href={`/imovel/${atual.slug}`} className="group">
                    <span>
                      <small>{atual.bairro}, RJ</small>
                      {atual.nome}
                    </span>
                    <ArrowUpRight aria-hidden size={20} />
                  </Link>
                </div>
                {total > 1 && (
                  <div className="comandos">
                    <button
                      type="button"
                      aria-label="Empreendimento anterior"
                      onClick={() => mover(-1)}
                      className="controle-foto"
                    >
                      <ArrowLeft aria-hidden />
                    </button>
                    <span className="contador" aria-hidden>
                      {numero(indice + 1)} <i /> {numero(total)}
                    </span>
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
              </div>
            )}
          </div>
          <div className="acoes-capa">
            <a className="explorar" href="#destaques">
              <span>
                <ArrowDown aria-hidden size={19} />
              </span>
              <strong>Explorar imóveis</strong>
            </a>
            <ControleMovimento />
          </div>
          <a href="#busca" className="atalho-busca">
            <Search size={18} aria-hidden />
            Buscar
          </a>
        </div>
        <div className="container-site">{children}</div>
      </div>
      <div ref={percurso} aria-hidden className="percurso" />
      <span className="ancora-filtros" id="busca" />
    </section>
  );
}
