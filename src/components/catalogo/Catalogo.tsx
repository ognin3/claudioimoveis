"use client";

import { IconeWhatsApp } from "@/components/ui/IconeWhatsApp";
import { Panorama } from "@/components/ui/Panorama";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, ChevronRight, Heart, SlidersHorizontal } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Chip, ChipToggle } from "@/components/ui/Chip";
import { Select } from "@/components/ui/Select";
import { Sheet } from "@/components/ui/Sheet";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { useFavoritos } from "@/components/imovel/Favorito";
import { CardImovel } from "@/components/imovel/CardImovel";
import { rotuloStatus, type StatusImovel } from "@/components/ui/Badge";
import { linkWhatsApp } from "@/lib/whatsapp";
import {
  ROTULOS_QUARTOS,
  ROTULOS_ZONA,
  alternar,
  aplicarFiltros,
  escreverFiltros,
  filtrosVazios,
  lerFiltros,
  ordenar,
  temFiltroAtivo,
  type Filtros,
  type Ordenacao,
} from "@/lib/filtros";
import type {
  CardImovel as TipoCard,
  ConstrutoraResumo,
  RegiaoResumo,
} from "@/types/imovel";

const STATUS: StatusImovel[] = ["lancamento", "obras", "pronto"];
const POR_PAGINA = 12;

const OPCOES_ORDEM = [
  { valor: "destaque", rotulo: "Destaques primeiro" },
  { valor: "lancamento", rotulo: "Lançamentos primeiro" },
  { valor: "az", rotulo: "Nome (A a Z)" },
] as const;

/**
 * Catalogo. Layout inspirado nos portais de imovel: coluna fixa de filtros a
 * esquerda no desktop, resultados a direita, contagem sempre visivel.
 *
 * A coluna e `sticky` de proposito — o portal ensina que rolar a lista sem
 * perder o filtro de vista e o que faz a pessoa refinar em vez de desistir.
 * No mobile a mesma coluna vira bottom sheet.
 */
export function Catalogo({
  imoveis,
  regioes,
  construtoras,
}: {
  imoveis: TipoCard[];
  regioes: RegiaoResumo[];
  construtoras: ConstrutoraResumo[];
}) {
  const router = useRouter();
  const params = useSearchParams();
  const filtros = useMemo(() => lerFiltros(new URLSearchParams(params)), [params]);
  const ordem = (params.get("ordem") ?? "destaque") as Ordenacao;

  const [sheetAberto, setSheetAberto] = useState(false);
  const [visiveis, setVisiveis] = useState(POR_PAGINA);

  const favoritos = useFavoritos();
  const somenteFavoritos = params.get("favoritos") === "1";
  const base = useMemo(
    () => (somenteFavoritos ? imoveis.filter((i) => favoritos.has(i.slug)) : imoveis),
    [somenteFavoritos, favoritos, imoveis],
  );
  const resultados = useMemo(
    () => ordenar(aplicarFiltros(base, filtros), ordem),
    [base, filtros, ordem],
  );

  function navegar(novos: Filtros, novaOrdem: Ordenacao = ordem) {
    const busca = new URLSearchParams(escreverFiltros(novos, novaOrdem));
    if (somenteFavoritos) busca.set("favoritos", "1");
    const qs = busca.toString();
    // `scroll: false`: mexer no filtro nao deve jogar a pessoa para o topo.
    router.replace(qs ? `/imoveis?${qs}` : "/imoveis", { scroll: false });
    setVisiveis(POR_PAGINA);
  }

  const regioesPorZona = useMemo(() => {
    const mapa = new Map<string, RegiaoResumo[]>();
    for (const r of regioes) {
      const atual = mapa.get(r.zona) ?? [];
      atual.push(r);
      mapa.set(r.zona, atual);
    }
    return [...mapa.entries()];
  }, [regioes]);

  const regioesPopulares = useMemo(
    () => [...regioes].sort((a, b) => (b.total ?? 0) - (a.total ?? 0)).slice(0, 4),
    [regioes],
  );
  const regioesPopularesSlugs = new Set(regioesPopulares.map((regiao) => regiao.slug));
  const regiaoSecundariaSelecionada = filtros.regiao.some(
    (slug) => !regioesPopularesSlugs.has(slug),
  );

  const qtdFiltros =
    filtros.regiao.length +
    filtros.quartos.length +
    filtros.status.length +
    filtros.construtora.length;

  const controles = (
    <div className="divide-noite-800 divide-y">
      <GrupoFiltro titulo="Quartos">
        {ROTULOS_QUARTOS.map(({ valor, rotulo }) => (
          <ChipToggle
            key={valor}
            ativo={filtros.quartos.includes(valor)}
            onClick={() =>
              navegar({ ...filtros, quartos: alternar(filtros.quartos, valor) })
            }
          >
            {rotulo}
          </ChipToggle>
        ))}
      </GrupoFiltro>

      <GrupoFiltro titulo="Situação da obra">
        {STATUS.map((s) => (
          <ChipToggle
            key={s}
            ativo={filtros.status.includes(s)}
            onClick={() => navegar({ ...filtros, status: alternar(filtros.status, s) })}
          >
            {rotuloStatus[s]}
          </ChipToggle>
        ))}
      </GrupoFiltro>

      <GrupoFiltro titulo="Regiões com mais imóveis">
        {regioesPopulares.map((r) => (
          <ChipToggle
            key={r.slug}
            ativo={filtros.regiao.includes(r.slug)}
            onClick={() =>
              navegar({ ...filtros, regiao: alternar(filtros.regiao, r.slug) })
            }
          >
            {r.nome}
            {r.total ? <span className="ml-1.5 opacity-60">{r.total}</span> : null}
          </ChipToggle>
        ))}
      </GrupoFiltro>

      <GrupoFiltroRecolhivel
        titulo="Todas as regiões"
        inicialmenteAberto={regiaoSecundariaSelecionada}
      >
        <div className="space-y-5 pt-1">
          {regioesPorZona.map(([zona, lista]) => (
            <div key={zona}>
              <p className="text-noite-500 mb-2 font-sans text-xs font-semibold tracking-[0.08em] uppercase">
                {ROTULOS_ZONA[zona] ?? zona}
              </p>
              <div className="flex flex-wrap gap-2">
                {lista.map((r) => (
                  <ChipToggle
                    key={r.slug}
                    ativo={filtros.regiao.includes(r.slug)}
                    onClick={() =>
                      navegar({
                        ...filtros,
                        regiao: alternar(filtros.regiao, r.slug),
                      })
                    }
                  >
                    {r.nome}
                    {r.total ? (
                      <span className="ml-1.5 opacity-60">{r.total}</span>
                    ) : null}
                  </ChipToggle>
                ))}
              </div>
            </div>
          ))}
        </div>
      </GrupoFiltroRecolhivel>

      {construtoras.length > 1 && (
        <GrupoFiltroRecolhivel titulo="Construtora">
          <div className="flex flex-wrap gap-2 pt-1">
            {construtoras.map((c) => (
              <ChipToggle
                key={c.slug}
                ativo={filtros.construtora.includes(c.slug)}
                onClick={() =>
                  navegar({
                    ...filtros,
                    construtora: alternar(filtros.construtora, c.slug),
                  })
                }
              >
                {c.nome}
              </ChipToggle>
            ))}
          </div>
        </GrupoFiltroRecolhivel>
      )}
    </div>
  );

  const vista = somenteFavoritos
    ? base[0]
    : (imoveis.find((item) => item.slug === "heitor-dos-prazeres-colombina") ??
      imoveis[0]);

  return (
    <div className="container-site catalogo-interno pt-5 pb-20 sm:pt-8">
      <header className="capa-interna capa-catalogo">
        <Panorama foto={vista?.capa?.url} prioridade />
        <nav
          aria-label="Você está em"
          className="hidden font-sans text-xs text-white/90 sm:block"
        >
          <ol className="flex items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-noite-300 transition-colors">
                Início
              </Link>
            </li>
            <li aria-hidden>
              <ChevronRight className="size-3.5" />
            </li>
            <li aria-current="page" className="text-noite-300">
              Imóveis
            </li>
          </ol>
        </nav>

        <div className="flex flex-wrap items-end justify-between gap-5">
          <h1 className="titulo-interno">
            {somenteFavoritos ? (
              <>
                Meus <em>favoritos</em>
              </>
            ) : (
              <>
                Imóveis no <em>Rio e região</em>
              </>
            )}
          </h1>
          <Link
            className={
              somenteFavoritos ? "link-seta gap-2" : "link-seta gap-2 max-sm:hidden"
            }
            href={somenteFavoritos ? "/imoveis" : "/imoveis?favoritos=1"}
          >
            <Heart className="order-last" aria-hidden />
            {somenteFavoritos ? "Ver todos os imóveis" : "Meus favoritos"}
          </Link>
        </div>
      </header>
      {somenteFavoritos && base.length === 0 ? (
        <div className="py-20 text-center">
          <Heart
            aria-hidden
            strokeWidth={1.3}
            className="text-ouro-400 mx-auto mb-5 size-12"
          />
          <p className="font-display text-noite-50 text-2xl">
            Nenhum imóvel salvo por aqui
          </p>
          <p className="mx-auto mt-3 max-w-sm">
            Toque no coração de um imóvel para guardá-lo neste navegador e comparar
            depois.
          </p>
          <Link href="/imoveis" className={buttonClasses("primary", "md", "mt-7")}>
            Explorar imóveis
          </Link>
        </div>
      ) : (
        <div className="mt-4 sm:mt-7 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-7">
          {/* ------------------------------------------------ Coluna de filtros */}
          <aside className="hidden lg:block">
            <div className="border-noite-800 bg-noite-900 sticky top-24 max-h-[calc(100dvh-8rem)] [scrollbar-width:thin] [scrollbar-color:var(--color-noite-600)_transparent] overflow-y-auto rounded-2xl border px-4 py-1">
              <div className="border-noite-800 flex items-center justify-between border-b py-4">
                <p className="text-noite-50 font-sans text-sm font-semibold">Filtros</p>
                {temFiltroAtivo(filtros) && (
                  <button
                    type="button"
                    onClick={() => navegar(filtrosVazios)}
                    className="text-ouro-400 hover:text-ouro-300 font-sans text-xs font-medium"
                  >
                    Limpar ({qtdFiltros})
                  </button>
                )}
              </div>
              {controles}
            </div>
          </aside>

          {/* --------------------------------------------------- Resultados */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-noite-200 text-sm font-medium" role="status">
                <strong className="text-noite-50 text-lg font-semibold tabular-nums">
                  {resultados.length}
                </strong>{" "}
                {resultados.length === 1 ? "imóvel encontrado" : "imóveis encontrados"}
              </p>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSheetAberto(true)}
                  className="max-sm:gap-1.5 max-sm:px-3 lg:hidden"
                >
                  <SlidersHorizontal className="size-4" aria-hidden />
                  Filtrar
                  {qtdFiltros > 0 && (
                    <span className="bg-ouro-400 text-noite-950 ml-1 grid size-5 place-items-center rounded-full text-xs font-semibold">
                      {qtdFiltros}
                    </span>
                  )}
                </Button>

                <Select
                  rotuloAcessivel="Ordenar imóveis"
                  valor={ordem}
                  onValorChange={(v) => navegar(filtros, v as Ordenacao)}
                  opcoes={OPCOES_ORDEM}
                  className="h-11 text-xs max-sm:px-3 sm:text-sm"
                />
              </div>
            </div>

            {temFiltroAtivo(filtros) && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {filtros.quartos.map((q) => (
                  <Chip
                    key={`q${q}`}
                    onRemover={() =>
                      navegar({ ...filtros, quartos: alternar(filtros.quartos, q) })
                    }
                  >
                    {ROTULOS_QUARTOS.find((r) => r.valor === q)?.rotulo}
                  </Chip>
                ))}
                {filtros.status.map((s) => (
                  <Chip
                    key={s}
                    onRemover={() =>
                      navegar({ ...filtros, status: alternar(filtros.status, s) })
                    }
                  >
                    {rotuloStatus[s]}
                  </Chip>
                ))}
                {filtros.regiao.map((slug) => (
                  <Chip
                    key={slug}
                    onRemover={() =>
                      navegar({ ...filtros, regiao: alternar(filtros.regiao, slug) })
                    }
                  >
                    {regioes.find((r) => r.slug === slug)?.nome ?? slug}
                  </Chip>
                ))}
                {filtros.construtora.map((slug) => (
                  <Chip
                    key={slug}
                    onRemover={() =>
                      navegar({
                        ...filtros,
                        construtora: alternar(filtros.construtora, slug),
                      })
                    }
                  >
                    {construtoras.find((c) => c.slug === slug)?.nome ?? slug}
                  </Chip>
                ))}
                <button
                  type="button"
                  onClick={() => navegar(filtrosVazios)}
                  className="text-ouro-400 hover:text-ouro-300 ml-1 font-sans text-sm font-medium underline underline-offset-2"
                >
                  Limpar filtros
                </button>
              </div>
            )}

            {resultados.length === 0 ? (
              <VazioSemResultado onLimpar={() => navegar(filtrosVazios)} />
            ) : (
              <>
                <div className="mt-6 grid gap-5 sm:grid-cols-2 min-[87.5rem]:grid-cols-3">
                  {resultados.slice(0, visiveis).map((imovel, i) => (
                    <ScrollReveal
                      key={imovel.id}
                      atraso={(i % 3) * 40}
                      className="h-full [&>article]:h-full"
                    >
                      <CardImovel
                        imovel={imovel}
                        prioridade={i === 0}
                        nivelTitulo="h2"
                        sizes="(min-width: 1400px) and (min-resolution: 1.5dppx) 320px, (min-width: 1024px) and (min-resolution: 1.5dppx) calc(45vw - 150px), (min-width: 1024px) 480px, (min-width: 640px) 46vw, calc(100vw - 40px)"
                      />
                    </ScrollReveal>
                  ))}
                </div>

                {resultados.length > visiveis && (
                  <div className="mt-10 flex justify-center">
                    <Button
                      variant="outline"
                      size="lg"
                      onClick={() => setVisiveis((v) => v + POR_PAGINA)}
                    >
                      Carregar mais ({resultados.length - visiveis} restantes)
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
      <Sheet
        open={sheetAberto}
        onOpenChange={setSheetAberto}
        titulo="Filtrar imóveis"
        rodape={
          <div className="flex gap-3">
            {temFiltroAtivo(filtros) && (
              <Button variant="ghost" onClick={() => navegar(filtrosVazios)}>
                Limpar
              </Button>
            )}
            <Button className="flex-1" onClick={() => setSheetAberto(false)}>
              Ver {resultados.length} {resultados.length === 1 ? "imóvel" : "imóveis"}
            </Button>
          </div>
        }
      >
        {controles}
      </Sheet>
    </div>
  );
}

function GrupoFiltro({
  titulo,
  children,
}: {
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <div className="py-4">
      <p className="text-noite-200 mb-3 font-sans text-sm font-semibold">{titulo}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function GrupoFiltroRecolhivel({
  titulo,
  children,
  inicialmenteAberto = false,
}: {
  titulo: string;
  children: React.ReactNode;
  inicialmenteAberto?: boolean;
}) {
  const [aberto, setAberto] = useState(inicialmenteAberto);

  return (
    <div className="py-2" data-open={aberto || undefined}>
      <button
        type="button"
        aria-expanded={aberto}
        onClick={() => setAberto((atual) => !atual)}
        className="text-noite-200 hover:text-noite-50 flex min-h-11 w-full items-center justify-between gap-3 font-sans text-sm font-semibold"
      >
        {titulo}
        <ChevronDown
          className="t-accordion-chevron text-noite-500 size-4 shrink-0"
          aria-hidden
        />
      </button>
      <div className="t-accordion-panel" aria-hidden={!aberto} inert={!aberto}>
        <div className="t-accordion-inner pb-3">{children}</div>
      </div>
    </div>
  );
}

function VazioSemResultado({ onLimpar }: { onLimpar: () => void }) {
  return (
    <div className="border-noite-800 mt-6 rounded-[length:var(--radius-card)] border border-dashed py-16 text-center">
      <p className="font-display text-noite-50 text-xl font-semibold">
        Nenhum imóvel com esses filtros
      </p>
      <p className="text-noite-400 mx-auto mt-2 max-w-sm text-sm">
        Talvez o Cláudio tenha algo parecido que ainda não está no site. Vale perguntar.
      </p>
      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Button variant="outline" onClick={onLimpar}>
          Limpar filtros
        </Button>
        <a
          href={linkWhatsApp({ tipo: "catalogo" })}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClasses("whatsapp", "md")}
        >
          <IconeWhatsApp className="size-5" /> Perguntar no WhatsApp
        </a>
      </div>
    </div>
  );
}
