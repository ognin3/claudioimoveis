"use client";

import { useEffect, useRef } from "react";
import { useMovimentoAtivado } from "./Movimento";
import { ArrowLeft, ArrowRight } from "lucide-react";

export function Trilho({
  children,
  titulo,
}: {
  children: React.ReactNode;
  titulo: React.ReactNode;
}) {
  const animar = useMovimentoAtivado();
  const raiz = useRef<HTMLElement>(null);
  const faixa = useRef<HTMLDivElement>(null);
  const janela = useRef<HTMLDivElement>(null);
  const passos = useRef<number[]>([]);

  useEffect(() => {
    const secao = raiz.current!;
    const moldura = janela.current!;
    const trilho = faixa.current!;
    const movimento = window.matchMedia("(prefers-reduced-motion: no-preference)");
    let largura = 0,
      percurso = 0,
      anterior = -1;

    function atualizar() {
      if (!percurso) return;
      const proporcao = Math.min(
        1,
        Math.max(0, -secao.getBoundingClientRect().top / percurso),
      );
      if (anterior === proporcao) return;
      anterior = proporcao;
      moldura.style.setProperty("--fracao", proporcao.toFixed(5));
      trilho.style.transform = `translate3d(${-largura * proporcao}px,0,0)`;
    }

    function medir() {
      // Se a linha inteira não couber na altura útil (zoom, modo paisagem,
      // fontes ampliadas), mantenha os links na grade vertical.
      const candidatos = Array.from(trilho.querySelectorAll("article"));
      const espaco = window.innerHeight;
      const ativar =
        (animar || movimento.matches) && candidatos.length > 1 && espaco >= 600;
      secao.toggleAttribute("data-trilho", ativar);
      largura = trilho.scrollWidth - trilho.clientWidth;
      const cabe = ativar && largura > 0 && moldura.scrollHeight <= espaco + 1;
      secao.toggleAttribute("data-trilho", cabe);
      percurso = cabe ? Math.round(largura * (window.innerWidth < 768 ? 1.1 : 0.8)) : 0;
      secao.style.setProperty("--percurso", percurso + "px");
      anterior = -1;
      if (!cabe) {
        passos.current = [];
        trilho.style.removeProperty("transform");
        return;
      }
      passos.current = candidatos.map(
        (card) => Math.min(1, card.offsetLeft / largura) * percurso,
      );
      atualizar();
    }

    // Mantém o item focado dentro da tela, inclusive com Shift+Tab.
    function aoFocar(evento: FocusEvent) {
      if (
        !percurso ||
        !(evento.target instanceof Element) ||
        !evento.target.matches(":focus-visible")
      )
        return;
      const cartao = evento.target.closest("article");
      if (!cartao) return;
      const pos = cartao.getBoundingClientRect();
      if (pos.left >= 0 && pos.right <= window.innerWidth) return;
      const i = Array.from(trilho.children).indexOf(cartao);
      window.scrollBy({
        top: secao.getBoundingClientRect().top + passos.current[i],
        behavior: "instant",
      });
    }

    medir();
    const tamanho = new ResizeObserver(medir);
    tamanho.observe(trilho);
    movimento.addEventListener("change", medir);
    window.addEventListener("resize", medir);
    window.addEventListener("scroll", atualizar, { passive: true });
    trilho.addEventListener("focusin", aoFocar);
    return () => {
      tamanho.disconnect();
      movimento.removeEventListener("change", medir);
      window.removeEventListener("resize", medir);
      window.removeEventListener("scroll", atualizar);
      trilho.removeEventListener("focusin", aoFocar);
    };
  }, [animar]);

  function avancar(sentido: number) {
    const atual = -raiz.current!.getBoundingClientRect().top;
    const lista = sentido === 1 ? passos.current : [...passos.current].reverse();
    const proximo = lista.find((p) => (p - atual) * sentido > 2) ?? lista[0];
    window.scrollBy({ top: proximo - atual, behavior: "smooth" });
  }

  return (
    <section
      id="destaques"
      ref={raiz}
      className="selecao"
      aria-labelledby="titulo-destaques"
    >
      <div className="moldura" ref={janela}>
        <div className="container-site">
          <div className="cabecalho-secao">
            {titulo}
            <div className="controle-trilho">
              <button
                type="button"
                onClick={() => avancar(-1)}
                className="controle-foto"
                aria-label="Destaque anterior"
              >
                <ArrowLeft aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => avancar(1)}
                className="controle-foto"
                aria-label="Próximo destaque"
              >
                <ArrowRight aria-hidden />
              </button>
            </div>
          </div>
          <div className="editorial" ref={faixa}>
            {children}
          </div>
          <div className="progresso-trilho" aria-hidden />
        </div>
      </div>
    </section>
  );
}
