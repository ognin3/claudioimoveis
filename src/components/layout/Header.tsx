"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { ArrowUpRight, Heart, Menu } from "lucide-react";
import { Marca } from "./Marca";
import { useFavoritos } from "@/components/imovel/Favorito";
import { IconeWhatsApp } from "@/components/ui/IconeWhatsApp";
import { Sheet } from "@/components/ui/Sheet";
import { linkWhatsApp } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { site } from "@/lib/site";

const links = [
  { href: "/", rotulo: "Início" },
  { href: "/imoveis", rotulo: "Imóveis" },
  { href: "/#regioes", rotulo: "Regiões" },
  { href: "/sobre", rotulo: "Sobre" },
  { href: "/contato", rotulo: "Contato" },
] as const;

export function Header() {
  const caminho = usePathname();
  const [menuAberto, setMenuAberto] = useState(false);
  const [foraDaCapa, setForaDaCapa] = useState(false);
  const [emRegioes, setEmRegioes] = useState(false);
  const favoritos = useFavoritos();

  useEffect(() => {
    if (caminho !== "/") return;
    // A vitrine continua sob o menu enquanto a rolagem troca os imóveis.
    const capa = document.querySelector(".abertura .paisagem");
    const regioes = document.getElementById("regioes");
    const observador = new IntersectionObserver(
      ([entrada]) => setForaDaCapa(!entrada.isIntersecting),
      { rootMargin: "-84px 0px 0px" },
    );
    const guia = new IntersectionObserver(
      ([entrada]) => setEmRegioes(entrada.isIntersecting),
      { rootMargin: "-84px 0px -50% 0px" },
    );
    if (capa) observador.observe(capa);
    if (regioes) guia.observe(regioes);
    return () => {
      observador.disconnect();
      guia.disconnect();
    };
  }, [caminho]);

  const atual = caminho === "/" && emRegioes ? "/#regioes" : caminho;
  const ativo = (href: string) =>
    atual === href ||
    (href === "/imoveis" &&
      (caminho.startsWith("/imovel/") || caminho.startsWith("/imoveis/")));

  return (
    <header
      className={cn(
        "site-header fixed inset-x-0 top-0 z-40 border-b transition-colors duration-300",
        caminho === "/" && !foraDaCapa
          ? "border-transparent bg-transparent"
          : "bg-noite-950/95 border-white/10 backdrop-blur-lg",
      )}
    >
      <a
        href="#conteudo-principal"
        className="focus:bg-noite-950 sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-10 focus:p-3"
      >
        Pular para o conteúdo
      </a>
      <div className="container-site flex h-[4.5rem] items-center justify-between gap-2 sm:h-21">
        <Link href="/" className="flex shrink-0">
          <Marca />
          <span className="sr-only">, página inicial</span>
        </Link>
        <nav
          className="hidden items-center gap-7 lg:flex lg:pl-16 xl:gap-10"
          aria-label="Navegação principal"
        >
          {links.map(({ href, rotulo }) => (
            <Link
              key={href}
              prefetch={false}
              href={href}
              aria-current={ativo(href) ? "page" : undefined}
              className={cn(
                "hover:text-ouro-300 relative py-3 text-[.94rem] font-medium text-white/90 transition-colors",
                ativo(href) &&
                  "text-ouro-300 after:bg-ouro-400 after:absolute after:inset-x-[20%] after:bottom-1 after:h-px",
              )}
            >
              {rotulo}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1 sm:gap-3">
          <Link
            prefetch={false}
            href="/imoveis?favoritos=1"
            aria-label={
              favoritos.size
                ? `Meus favoritos, ${favoritos.size} ${favoritos.size === 1 ? "imóvel" : "imóveis"}`
                : "Meus favoritos"
            }
            title="Meus favoritos"
            className="motion-button hover:text-ouro-300 relative grid size-11 place-items-center rounded-full text-white"
          >
            <Heart className="size-[1.35rem]" strokeWidth={1.65} aria-hidden />
            {favoritos.size > 0 && (
              <span
                aria-hidden="true"
                className="bg-ouro-400 text-noite-950 absolute top-0.5 right-0.5 grid h-4 min-w-4 place-items-center rounded-full text-[10px] font-bold"
              >
                {favoritos.size}
              </span>
            )}
          </Link>
          <a
            data-whatsapp="cabecalho"
            href={linkWhatsApp()}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Falar com Cláudio no WhatsApp"
            className="motion-button border-ouro-300/80 bg-noite-950/25 text-ouro-200 hover:bg-ouro-300 hover:text-noite-950 flex h-11 min-w-11 items-center justify-center gap-2 rounded-full border text-sm font-bold sm:px-5"
          >
            <IconeWhatsApp className="size-5" />
            <span className="hidden sm:inline">Falar com Cláudio</span>
          </a>
          <button
            type="button"
            onClick={() => setMenuAberto(true)}
            aria-label="Abrir menu"
            aria-expanded={menuAberto}
            className="text-noite-50 grid size-11 place-items-center lg:hidden"
          >
            <Menu aria-hidden />
          </button>
        </div>
      </div>
      <Sheet open={menuAberto} onOpenChange={setMenuAberto} titulo="Navegação">
        <nav aria-label="Navegação mobile" className="divide-noite-700 divide-y">
          {links.map(({ href, rotulo }) => (
            <Link
              prefetch={false}
              href={href}
              key={href}
              onClick={() => setMenuAberto(false)}
              aria-current={ativo(href) ? "page" : undefined}
              className="text-noite-100 aria-[current=page]:text-ouro-400 flex min-h-14 items-center justify-between text-lg font-semibold"
            >
              {rotulo}
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          ))}
        </nav>
        <p className="text-noite-400 my-5 text-sm">Atendimento direto · {site.creci}</p>
      </Sheet>
    </header>
  );
}
