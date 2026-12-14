"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Carrossel sobre CSS scroll-snap. Sem biblioteca: o navegador ja faz arrasto,
 * inercia e snap nativamente, o que da rolagem melhor no mobile do que qualquer
 * lib JS — e custa ~1 KB em vez de 15-30 KB.
 *
 * Uso: galeria de fotos e de plantas do imovel (Fase 5).
 * Acessibilidade: a trilha e focavel e rola por teclado; cada slide e um listitem.
 */
export function Carousel({
  children,
  rotuloAcessivel,
  inicial = 0,
  focar = false,
  vizinhos = 1,
  miniaturas,
  atalhos,
  className,
}: {
  children: React.ReactNode[];
  rotuloAcessivel: string;
  inicial?: number;
  focar?: boolean;
  /** Mantém o espaço de todas as fotos sem iniciar o download das distantes. */
  vizinhos?: number;
  miniaturas?: (string | null)[];
  atalhos?: React.ReactNode[];
  className?: string;
}) {
  const trilhaRef = useRef<HTMLUListElement>(null);
  const [indice, setIndice] = useState(inicial);
  const total = children.length;
  const fotos = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const faixa = fotos.current;
    const ativa = faixa?.children[indice] as HTMLElement | undefined;
    if (!faixa || !ativa) return;
    faixa.scrollTo({
      left: ativa.offsetLeft - (faixa.clientWidth - ativa.offsetWidth) / 2,
    });
  }, [indice]);

  const iniciar = useCallback(
    (trilha: HTMLUListElement | null) => {
      trilhaRef.current = trilha;
      if (focar) trilha?.focus({ preventScroll: true });
      if (trilha && inicial > 0) {
        trilha.scrollTo({ left: inicial * trilha.clientWidth, behavior: "instant" });
      }
    },
    [inicial, focar],
  );

  const irPara = useCallback((alvo: number) => {
    const trilha = trilhaRef.current;
    if (!trilha) return;
    const slide = trilha.children[alvo] as HTMLElement | undefined;
    if (!slide) return;
    // Atualiza o indicador na hora, sem esperar o scroll suave terminar: o contador
    // mudar junto com o clique da a sensacao de resposta imediata. O listener
    // de scroll abaixo continua cuidando do caso de arrastar com o dedo.
    setIndice(alvo);
    const salto = Math.abs(trilha.scrollLeft - slide.offsetLeft) > trilha.clientWidth + 1;
    trilha.scrollTo({ left: slide.offsetLeft, behavior: salto ? "instant" : "auto" });
  }, []);

  // Deriva o indice da posicao real de scroll — mantem os contadores corretos mesmo
  // quando a pessoa arrasta com o dedo em vez de usar as setas.
  useEffect(() => {
    const trilha = trilhaRef.current;
    if (!trilha) return;

    // Sem requestAnimationFrame de proposito: o navegador ja limita o evento de
    // scroll a taxa de quadros, e rAF fica estrangulado em aba oculta — os contadores
    // e o aviso de leitor de tela congelariam no slide errado.
    const aoRolar = () => {
      const largura = trilha.clientWidth;
      if (largura <= 0) return;
      const atual = Math.round(trilha.scrollLeft / largura);
      setIndice((anterior) => (anterior === atual ? anterior : atual));
    };

    trilha.addEventListener("scroll", aoRolar, { passive: true });
    return () => trilha.removeEventListener("scroll", aoRolar);
  }, []);

  if (total === 0) return null;

  return (
    <div
      className={cn("relative", className)}
      role="region"
      aria-roledescription="carrossel"
      aria-label={rotuloAcessivel}
      onKeyDown={(evento) => {
        if (evento.key !== "ArrowRight" && evento.key !== "ArrowLeft") return;
        evento.preventDefault();
        irPara(indice + (evento.key === "ArrowRight" ? 1 : -1));
      }}
    >
      <div className="relative">
        <ul
          ref={iniciar}
          tabIndex={0}
          className="flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overscroll-x-contain scroll-smooth [&::-webkit-scrollbar]:hidden"
        >
          {children.map((slide, i) => (
            <li
              key={i}
              className="w-full shrink-0 snap-center has-[button]:focus-within:outline-2 has-[button]:focus-within:-outline-offset-2"
              aria-label={`${i + 1} de ${total}`}
            >
              {Math.abs(i - indice) <= vizinhos ? (
                slide
              ) : (
                <div
                  aria-hidden
                  className="size-full bg-contain bg-center bg-no-repeat"
                  style={
                    miniaturas?.[i]?.startsWith("data:image/")
                      ? { backgroundImage: `url("${miniaturas[i]}")` }
                      : undefined
                  }
                />
              )}
            </li>
          ))}
        </ul>

        {total > 1 && (
          <>
            <BotaoNavegacao
              lado="anterior"
              desabilitado={indice === 0}
              onClick={() => irPara(indice - 1)}
            />
            <BotaoNavegacao
              lado="proximo"
              desabilitado={indice >= total - 1}
              onClick={() => irPara(indice + 1)}
            />

            <p
              className="bg-noite-950/80 pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full px-3 py-1 text-xs font-semibold text-white tabular-nums"
              aria-live="polite"
            >
              <span className="sr-only">Imagem </span>
              {indice + 1} / {total}
            </p>
          </>
        )}
      </div>
      {atalhos && total > 1 && (
        <div className="miniaturas-galeria" ref={fotos}>
          {atalhos.map((foto, i) => (
            <button
              type="button"
              key={i}
              aria-label={`Ver foto ${i + 1} de ${total}`}
              aria-current={indice === i ? "true" : undefined}
              onClick={() => irPara(i)}
            >
              {foto}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function BotaoNavegacao({
  lado,
  desabilitado,
  onClick,
}: {
  lado: "anterior" | "proximo";
  desabilitado: boolean;
  onClick: () => void;
}) {
  const Icone = lado === "anterior" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={desabilitado}
      aria-label={lado === "anterior" ? "Imagem anterior" : "Próxima imagem"}
      className={cn(
        "absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full",
        "text-noite-100 bg-noite-900/80 ring-noite-700 shadow-[var(--shadow-card)] ring-1 backdrop-blur",
        "hover:bg-noite-700 transition-[transform,background-color,opacity] duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] hover:scale-105 active:scale-95 disabled:pointer-events-none disabled:opacity-0",
        lado === "anterior" ? "left-3" : "right-3",
      )}
    >
      <Icone className="size-5" aria-hidden />
    </button>
  );
}
