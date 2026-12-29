"use client";

import { IconeWhatsApp } from "@/components/ui/IconeWhatsApp";
import { destaquesCatalogo } from "@/lib/destaques-catalogo";
import { CapaCatalogo } from "./CapaCatalogo";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BedDouble,
  Building2,
  ChevronDown,
  Heart,
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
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
  buscarPorTexto,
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

type PropsCatalogo = {
  imoveis: TipoCard[];
  regioes: RegiaoResumo[];
  construtoras: ConstrutoraResumo[];
};

export function Catalogo(props: PropsCatalogo) {
  const params = useSearchParams();
  return <CatalogoVista {...props} parametros={params.toString()} />;
}

export function CatalogoVista({
  imoveis,
  regioes,
  construtoras,
  parametros = "",
}: PropsCatalogo & { parametros?: string }) {
  const params = useMemo(() => new URLSearchParams(parametros), [parametros]);
  const filtros = useMemo(() => lerFiltros(params), [params]);
  const ordem = (params.get("ordem") ?? "destaque") as Ordenacao;

  const termo = params.get("q") ?? "";
  const pesquisa = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const campo = pesquisa.current;
    const atual = new URLSearchParams(window.location.search).get("q") ?? "";
    if (campo && atual === termo && campo.value.trim() !== termo) campo.value = termo;
  }, [termo]);
  const [lista, mudarVista] = useState(false);
  const barra = useRef<HTMLDivElement>(null);
  const [sheetAberto, setSheetAberto] = useState(false);
  const [visiveis, setVisiveis] = useState(POR_PAGINA);

  const favoritos = useFavoritos();
  const somenteFavoritos = params.get("favoritos") === "1";
  const base = useMemo(
    () => (somenteFavoritos ? imoveis.filter((i) => favoritos.has(i.slug)) : imoveis),
    [somenteFavoritos, favoritos, imoveis],
  );
  const resultados = useMemo(
    () => ordenar(buscarPorTexto(aplicarFiltros(base, filtros), termo), ordem),
    [base, filtros, ordem, termo],
  );

  function mostrarInicio() {
    const el = barra.current;
    if (!el || !el.parentElement) return;
    if (el.parentElement.getBoundingClientRect().top < 0) {
      el.parentElement.scrollIntoView({ behavior: "instant" });
    }
  }

  function navegar(
    novos: Filtros,
    novaOrdem: Ordenacao = ordem,
    texto = pesquisa.current?.value ?? termo,
  ) {
    const busca = new URLSearchParams(escreverFiltros(novos, novaOrdem));
    if (somenteFavoritos) busca.set("favoritos", "1");
    atualizarBusca(texto, busca);
  }

  // A URL já reflete o último clique mesmo antes de o Next atualizar useSearchParams.
  function atualizarBusca(
    texto: string,
    busca = new URLSearchParams(window.location.search),
  ) {
    if (texto.trim()) busca.set("q", texto.trim());
    else busca.delete("q");
    const qs = busca.toString();
    // O Pixel não deve acompanhar consultas privadas na URL do catálogo.
    if (qs) window.fbq?.("consent", "revoke");
    window.history.replaceState(null, "", qs ? `/imoveis?${qs}` : "/imoveis");
    setVisiveis(POR_PAGINA);
    if (!sheetAberto) mostrarInicio();
  }
  function limpar() {
    navegar(filtrosVazios, ordem, "");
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

  const cenas = useMemo(
    () => (somenteFavoritos ? base.slice(0, 3) : destaquesCatalogo(base)),
    [base, somenteFavoritos],
  );

  return (
    <>
      <CapaCatalogo cenas={cenas} salvos={somenteFavoritos} />
      <div className="container-site catalogo-interno resultado-catalogo">
        {base.length > 0 && (
          <div className="barra-catalogo" ref={barra}>
            <div className="campo-busca">
              <Search size={21} aria-hidden />
              <input
                type="search"
                aria-label="Buscar imóveis"
                placeholder="Buscar imóvel ou bairro"
                ref={pesquisa}
                defaultValue={termo}
                maxLength={90}
                onChange={(e) => atualizarBusca(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.currentTarget.blur();
                    mostrarInicio();
                  }
                }}
              />
              {termo && (
                <button
                  type="button"
                  aria-label="Limpar busca"
                  onClick={() => atualizarBusca("")}
                >
                  <X size={17} aria-hidden />
                </button>
              )}
            </div>
            <label className="campo-opcao">
              <BedDouble aria-hidden size={21} />
              <select
                aria-label="Quartos"
                value={filtros.quartos.length > 1 ? "varios" : (filtros.quartos[0] ?? "")}
                onChange={(e) =>
                  navegar({
                    ...filtros,
                    quartos: e.target.value ? [Number(e.target.value)] : [],
                  })
                }
              >
                <option value="">Quartos</option>
                {filtros.quartos.length > 1 && (
                  <option disabled value="varios">
                    Várias opções
                  </option>
                )}
                {ROTULOS_QUARTOS.map(({ valor, rotulo }) => (
                  <option key={valor} value={valor}>
                    {rotulo}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} aria-hidden />
            </label>
            <label className="campo-opcao">
              <Building2 size={20} aria-hidden />
              <select
                aria-label="Situação da obra"
                value={filtros.status.length > 1 ? "varios" : (filtros.status[0] ?? "")}
                onChange={(e) =>
                  navegar({
                    ...filtros,
                    status: e.target.value ? [e.target.value as StatusImovel] : [],
                  })
                }
              >
                <option value="">Situação da obra</option>
                {filtros.status.length > 1 && (
                  <option disabled value="varios">
                    Várias opções
                  </option>
                )}
                {STATUS.map((valor) => (
                  <option key={valor} value={valor}>
                    {rotuloStatus[valor]}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} aria-hidden />
            </label>
            <button
              className="abrir-filtros"
              type="button"
              aria-label={qtdFiltros ? `Filtrar ${qtdFiltros} filtros ativos` : "Filtrar"}
              onClick={() => setSheetAberto(true)}
            >
              <SlidersHorizontal size={18} aria-hidden />
              <span>Filtrar</span>
              {qtdFiltros > 0 && <b>{qtdFiltros}</b>}
            </button>
          </div>
        )}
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
          <div>
            <div className="acoes-resultados">
              <p role="status">
                <strong>{resultados.length}</strong>{" "}
                {resultados.length === 1 ? "imóvel encontrado" : "imóveis encontrados"}
              </p>
              <div className="ordem-catalogo">
                <Link
                  className="link-favoritos"
                  aria-label={
                    somenteFavoritos ? "Ver todos os imóveis" : "Meus favoritos"
                  }
                  href={somenteFavoritos ? "/imoveis" : "/imoveis?favoritos=1"}
                >
                  <Heart
                    size={17}
                    fill={somenteFavoritos ? "currentColor" : "none"}
                    aria-hidden
                  />
                  <span>{somenteFavoritos ? "Todos os imóveis" : "Meus favoritos"}</span>
                </Link>
                <Select
                  rotuloAcessivel="Ordenar imóveis"
                  valor={ordem}
                  onValorChange={(v) => navegar(filtros, v as Ordenacao)}
                  opcoes={OPCOES_ORDEM}
                  className="h-11 text-xs max-sm:px-3 sm:text-sm"
                />
                <div className="modo-catalogo">
                  <button
                    type="button"
                    aria-label="Exibir em grade"
                    aria-pressed={!lista}
                    onClick={() => mudarVista(false)}
                  >
                    <LayoutGrid size={18} aria-hidden />
                  </button>
                  <button
                    type="button"
                    aria-label="Exibir em lista"
                    aria-pressed={lista}
                    onClick={() => mudarVista(true)}
                  >
                    <List size={20} aria-hidden />
                  </button>
                </div>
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
                  onClick={limpar}
                  className="text-ouro-400 hover:text-ouro-300 ml-1 font-sans text-sm font-medium underline underline-offset-2"
                >
                  Limpar filtros
                </button>
              </div>
            )}

            {resultados.length === 0 ? (
              <VazioSemResultado onLimpar={limpar} />
            ) : (
              <>
                <div className="grade-imoveis" data-lista={lista || undefined}>
                  {resultados.slice(0, visiveis).map((imovel, i) => (
                    <ScrollReveal
                      key={imovel.id}
                      atraso={(i % 3) * 40}
                      className="h-full [&>article]:h-full"
                    >
                      <CardImovel
                        imovel={imovel}
                        nivelTitulo="h2"
                        sizes={
                          lista
                            ? "(min-width: 1440px) 580px, (min-width: 640px) 44vw, calc(100vw - 40px)"
                            : "(min-width: 960px) and (max-resolution: 1.49dppx) 640px, (min-width: 1440px) 415px, (min-width: 960px) 30vw, (min-width: 640px) 46vw, calc(100vw - 40px)"
                        }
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
        )}
      </div>
      <Sheet
        className="painel-filtros"
        open={sheetAberto}
        onOpenChange={setSheetAberto}
        titulo="Filtrar imóveis"
        rodape={
          <div className="flex gap-3">
            {temFiltroAtivo(filtros) && (
              <Button variant="ghost" onClick={limpar}>
                Limpar
              </Button>
            )}
            <Button
              className="flex-1"
              onClick={() => {
                setSheetAberto(false);
                requestAnimationFrame(mostrarInicio);
              }}
            >
              Ver {resultados.length} {resultados.length === 1 ? "imóvel" : "imóveis"}
            </Button>
          </div>
        }
      >
        {controles}
      </Sheet>
    </>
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
          data-whatsapp="catalogo"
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
