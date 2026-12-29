import { Compartilhar } from "@/components/imovel/Compartilhar";
import { linkWhatsApp } from "@/lib/whatsapp";
import { IconeWhatsApp } from "@/components/ui/IconeWhatsApp";
import { WhatsAppFAB } from "@/components/layout/WhatsAppFAB";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Check, MapPin, ArrowLeft, ArrowRight } from "lucide-react";
import { rotuloStatus } from "@/components/ui/Badge";
import { LeadForm } from "@/components/conversao/LeadForm";
import { MobileLeadCTA } from "@/components/conversao/MobileLeadCTA";
import { JsonLd } from "@/components/seo/JsonLd";
import { Favorito } from "@/components/imovel/Favorito";
import { CardImovel } from "@/components/imovel/CardImovel";
import { GaleriaImovel } from "@/components/imovel/GaleriaImovel";
import { PlantaAmpliavel } from "@/components/imovel/PlantaAmpliavel";
import { LocalizacaoImovel } from "@/components/imovel/LocalizacaoImovel";
import { buscarImovel, buscarSlugsImoveis } from "@/lib/sanity/fetch";
import { descreverQuartos } from "@/lib/utils";
import {
  descricaoDoImovel,
  emLugar,
  jsonLdPerguntas,
  perguntasDoImovel,
  tituloDoImovel,
} from "@/lib/seo";
import { site } from "@/lib/site";
import type { PortableTextBlock } from "next-sanity";

/** Prerenderiza todos os imoveis publicados: sao poucos e viram landing de anuncio. */
export async function generateStaticParams() {
  const slugs = await buscarSlugsImoveis();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const imovel = await buscarImovel(slug);
  if (!imovel) return {};

  const titulo = tituloDoImovel(imovel, site.nome);
  const descricao = descricaoDoImovel(imovel, rotuloStatus[imovel.status]);
  const imagem = imovel.seo?.imagem?.url ?? imovel.capa.url;

  return {
    title: titulo,
    description: descricao,
    alternates: { canonical: `/imovel/${imovel.slug}` },
    openGraph: {
      type: "website",
      locale: site.locale,
      siteName: site.nome,
      url: `/imovel/${imovel.slug}`,
      title: titulo,
      description: descricao,
      images: [{ url: imagem, alt: imovel.nome }],
    },
  };
}

export default async function PaginaImovel({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const imovel = await buscarImovel(slug);
  if (!imovel) notFound();

  const perguntas = perguntasDoImovel(
    imovel,
    rotuloStatus[imovel.status],
    site.whatsappExibicao,
  );
  const ficha = imovel.fichaTecnica;
  const linhasFicha = [
    ficha?.totalUnidades && ["Unidades", String(ficha.totalUnidades)],
    ficha?.blocos && ["Blocos", String(ficha.blocos)],
    ficha?.pavimentos && ["Pavimentos", String(ficha.pavimentos)],
    ficha?.totalVagas && ["Vagas", String(ficha.totalVagas)],
    ficha?.areaTerreno && ["Terreno", `${ficha.areaTerreno.toLocaleString("pt-BR")} m²`],
    ficha?.entrega && ["Entrega", ficha.entrega],
  ].filter(Boolean) as Array<[string, string]>;

  return (
    <article className="ficha-interna pb-20">
      <JsonLd
        dados={{
          "@context": "https://schema.org",
          "@type": "ApartmentComplex",
          name: imovel.nome,
          url: `${site.url}/imovel/${imovel.slug}`,
          image: [imovel.capa.url, ...(imovel.galeria ?? []).map((foto) => foto.url)],
          description:
            imovel.chamada ??
            `${descreverQuartos(imovel.quartos)} ${emLugar(imovel.regiao.nome)}`,
          address: {
            "@type": "PostalAddress",
            streetAddress:
              imovel.locais?.find((local) => local.tipo === "empreendimento")?.endereco ??
              imovel.locais?.[0]?.endereco,
            addressLocality: imovel.regiao.nome,
            addressRegion: "RJ",
            addressCountry: "BR",
          },
          ...(imovel.coordenadas
            ? {
                geo: {
                  "@type": "GeoCoordinates",
                  latitude: imovel.coordenadas.lat,
                  longitude: imovel.coordenadas.lng,
                },
              }
            : {}),
          ...(imovel.fichaTecnica?.totalUnidades
            ? { numberOfAccommodationUnits: imovel.fichaTecnica.totalUnidades }
            : {}),
        }}
      />
      <JsonLd
        dados={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Início", item: site.url },
            {
              "@type": "ListItem",
              position: 2,
              name: imovel.regiao.nome,
              item: `${site.url}/imoveis/${imovel.regiao.slug}`,
            },
            {
              "@type": "ListItem",
              position: 3,
              name: imovel.nome,
              item: `${site.url}/imovel/${imovel.slug}`,
            },
          ],
        }}
      />
      <JsonLd
        dados={{ "@context": "https://schema.org", ...jsonLdPerguntas(perguntas) }}
      />
      <div className="container-site pt-7 sm:pt-9">
        <nav
          aria-label="Localização no site"
          className="text-noite-300 mb-6 flex items-center gap-2 text-sm"
        >
          <Link
            href="/imoveis"
            className="hover:text-ouro-300 inline-flex items-center gap-2"
          >
            <ArrowLeft aria-hidden className="size-4" />
            Imóveis
          </Link>
          <span className="text-noite-500" aria-hidden>
            /
          </span>
          <Link href={`/imoveis/${imovel.regiao.slug}`} className="hover:text-ouro-300">
            {imovel.regiao.nome}
          </Link>
        </nav>
        <div className="cabecalho-ficha flex items-end justify-between gap-3">
          <div>
            <p className="text-noite-300 text-xs font-semibold tracking-[0.1em] uppercase">
              <span className="text-ouro-400">{rotuloStatus[imovel.status]}</span> ·{" "}
              {imovel.construtora.nome}
            </p>
            <h1 className="titulo-interno mt-3">
              {imovel.nome.slice(0, imovel.nome.lastIndexOf(" ") + 1)}
              <em>{imovel.nome.slice(imovel.nome.lastIndexOf(" ") + 1)}</em>
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <Compartilhar nome={imovel.nome} />
            <Favorito nome={imovel.nome} slug={imovel.slug} />
            <a
              href="#condicoes"
              className="motion-button bg-ouro-400 hover:bg-ouro-300 text-noite-950 hidden h-12 items-center gap-3 rounded-xl px-6 text-sm font-bold lg:flex"
            >
              Consultar condições <ArrowRight className="size-4" aria-hidden />
            </a>
          </div>
        </div>
        <p className="text-noite-300 mt-3 flex items-start gap-2 text-sm sm:text-base">
          <MapPin className="text-ouro-400 mt-0.5 size-4 shrink-0" aria-hidden />
          {imovel.locais?.find((l) => l.tipo === "empreendimento")?.endereco ??
            imovel.locais?.[0]?.endereco ??
            imovel.regiao.nome}
        </p>
      </div>

      {/* Galeria */}
      <div className="container-site galeria-interna mt-7">
        <GaleriaImovel
          capa={imovel.capa}
          galeria={imovel.galeria ?? []}
          nome={imovel.nome}
        />
        <div className="atalhos-ficha">
          <nav aria-label="Nesta página">
            {!!imovel.descricao?.length && <a href="#sobre-imovel">Sobre</a>}
            {!!imovel.tipologias.length && <a href="#opcoes">Apartamentos</a>}
            {!!imovel.plantas?.length && <a href="#plantas">Plantas</a>}
            {!!imovel.diferenciais?.length && <a href="#diferenciais">Diferenciais</a>}
            {(!!imovel.locais?.length || imovel.coordenadas || imovel.textoRegiao) && (
              <a href="#localizacao">Localização</a>
            )}
          </nav>
          <p className="text-noite-500 text-xs">Imagens meramente ilustrativas.</p>
        </div>
      </div>

      <div className="container-site">
        <dl className="dados-imovel">
          <div>
            <dt className="text-noite-300">Configuração</dt>
            <dd className="text-noite-100 font-medium">
              {descreverQuartos(imovel.quartos)}
            </dd>
          </div>
          {imovel.areaMin && (
            <div>
              <dt className="text-noite-300">Área</dt>
              <dd className="text-noite-100 font-medium">
                {imovel.areaMin === imovel.areaMax
                  ? `${imovel.areaMin} m²`
                  : `${imovel.areaMin} a ${imovel.areaMax} m²`}
              </dd>
            </div>
          )}
          {!!imovel.vagasMax && (
            <div>
              <dt className="text-noite-300">Garagem</dt>
              <dd>{imovel.vagasMax > 1 ? `Até ${imovel.vagasMax} vagas` : "1 vaga"}</dd>
            </div>
          )}
          <div>
            <dt className="text-noite-300">Região</dt>
            <dd className="text-noite-100 font-medium">{imovel.regiao.nome}</dd>
          </div>
        </dl>
      </div>
      <div className="container-site mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_23rem] xl:gap-20">
        {/* Coluna de conteudo */}
        <div className="min-w-0">
          {imovel.descricao && imovel.descricao.length > 0 && (
            <section id="sobre-imovel">
              <h2 className="text-noite-50 text-[length:var(--text-h3)] font-semibold">
                Sobre o empreendimento
              </h2>
              <div className="text-noite-300 mt-4 space-y-4 leading-relaxed">
                {imovel.descricao.map((bloco) => (
                  <p key={bloco._key}>{textoDoBloco(bloco)}</p>
                ))}
              </div>
            </section>
          )}

          {imovel.tipologias.length > 0 && (
            <section id="opcoes" className="mt-12">
              <h2 className="text-noite-50 text-[length:var(--text-h3)] font-semibold">
                Opções de apartamento
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {imovel.tipologias.map((t) => (
                  <div
                    key={t.rotulo}
                    className="border-noite-800 bg-noite-900 rounded-[length:var(--radius-card)] border p-5"
                  >
                    {t.planta?.url && (
                      <PlantaAmpliavel
                        imagem={t.planta}
                        alt={`Planta ${t.rotulo} do ${imovel.nome}`}
                        rotulo={t.rotulo}
                        className="mb-4"
                      />
                    )}
                    <p className="text-noite-50 font-sans font-semibold">{t.rotulo}</p>
                    <p className="text-noite-400 mt-1 text-sm">
                      {t.quartos === 0
                        ? "Studio"
                        : t.quartos === 1
                          ? "1 quarto"
                          : `${t.quartos} quartos`}
                      {t.areaPrivativa && ` · ${t.areaPrivativa} m²`}
                      {t.vagas ? ` · ${t.vagas} vaga${t.vagas > 1 ? "s" : ""}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Plantas que o scrape trouxe sem indicar a qual tipologia pertencem.
              Ficam numa galeria propria ate alguem identificar no Studio. */}
          {imovel.plantas && imovel.plantas.length > 0 && (
            <section id="plantas" className="mt-12">
              <h2 className="text-noite-50 text-[length:var(--text-h3)] font-semibold">
                Plantas
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {imovel.plantas.map((p, i) => (
                  <PlantaAmpliavel
                    key={p.url}
                    imagem={p}
                    alt={p.alt ?? `${imovel.nome}, planta ${i + 1}`}
                    rotulo={p.rotulo ?? `Planta ${i + 1}`}
                  />
                ))}
              </div>
              <p className="text-noite-500 mt-2 font-sans text-xs">
                Imagens meramente ilustrativas. Medidas sujeitas a alteração.
              </p>
            </section>
          )}

          {imovel.diferenciais && imovel.diferenciais.length > 0 && (
            <section id="diferenciais" className="mt-12">
              <h2 className="text-noite-50 text-[length:var(--text-h3)] font-semibold">
                Lazer e diferenciais
              </h2>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {imovel.diferenciais.map((d) => (
                  <li key={d} className="text-noite-300 flex items-center gap-2 text-sm">
                    <Check className="text-ouro-400 size-4 shrink-0" aria-hidden />
                    {d}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {linhasFicha.length > 0 && (
            <section className="mt-12">
              <h2 className="text-noite-50 text-[length:var(--text-h3)] font-semibold">
                Ficha técnica
              </h2>
              <dl className="border-noite-800 mt-4 grid gap-x-8 gap-y-3 border-t pt-4 sm:grid-cols-2">
                {linhasFicha.map(([rotulo, valor]) => (
                  <div key={rotulo} className="flex justify-between gap-4">
                    <dt className="text-noite-500 text-sm">{rotulo}</dt>
                    <dd className="text-noite-100 font-sans text-sm font-medium">
                      {valor}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <LocalizacaoImovel
            locais={imovel.locais}
            coordenadas={imovel.coordenadas}
            textoRegiao={imovel.textoRegiao}
            nome={imovel.nome}
            regiao={imovel.regiao.nome}
          />

          <section className="mt-12" aria-labelledby="perguntas-imovel">
            <h2
              id="perguntas-imovel"
              className="text-noite-50 text-[length:var(--text-h3)] font-semibold"
            >
              Perguntas frequentes
            </h2>
            <div className="mt-4 space-y-3">
              {perguntas.map((item) => (
                <details
                  key={item.pergunta}
                  className="border-noite-800 bg-noite-900 rounded-[length:var(--radius-card)] border px-5 py-4"
                >
                  <summary className="text-noite-100 cursor-pointer font-sans font-semibold">
                    {item.pergunta}
                  </summary>
                  <p className="text-noite-400 mt-3 text-sm leading-relaxed">
                    {item.resposta}
                  </p>
                </details>
              ))}
            </div>
          </section>

          {imovel.textoLegal && (
            <div data-nosnippet>
              <p className="text-noite-400 border-noite-800 mt-12 border-t pt-6 text-xs leading-relaxed">
                {imovel.textoLegal}
              </p>
            </div>
          )}
        </div>

        {/* Coluna de conversao — sticky no desktop */}
        <aside id="condicoes" className="min-w-0">
          <div className="top-24 space-y-4 [@media(min-width:64rem)_and_(min-height:65rem)]:sticky">
            <LeadForm
              compacto
              origem="pagina-imovel"
              imovel={{
                id: imovel.id,
                slug: imovel.slug,
                nome: imovel.nome,
                bairro: imovel.regiao.nome,
              }}
            />
            <a
              className="text-ouro-300 hover:bg-noite-800 hidden min-h-12 items-center justify-center gap-2 rounded-full border border-white/20 text-sm font-semibold lg:flex"
              data-whatsapp="pagina-imovel"
              data-imovel={imovel.slug}
              href={linkWhatsApp({
                tipo: "imovel",
                nome: imovel.nome,
                bairro: imovel.regiao.nome,
              })}
              target="_blank"
              rel="noopener noreferrer"
            >
              <IconeWhatsApp className="size-5" /> Perguntar sobre este imóvel
            </a>
            <p className="text-noite-400 mt-3 text-center font-sans text-xs">
              Resposta direta com o corretor · {site.creci}
            </p>
          </div>
        </aside>
      </div>

      {imovel.relacionados.length > 0 && (
        <section className="container-site mt-20">
          <h2 className="text-noite-50 text-[length:var(--text-h3)] font-semibold">
            Outros imóveis {emLugar(imovel.regiao.nome)}
          </h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {imovel.relacionados.map((r) => (
              <CardImovel key={r.id} imovel={r} />
            ))}
          </div>
        </section>
      )}

      <div className="container-site mt-16">
        <Link
          href="/imoveis"
          className="text-ouro-400 hover:text-ouro-300 font-sans text-sm font-medium"
        >
          <ArrowLeft className="mr-1 inline size-4" aria-hidden /> Ver todos os imóveis
        </Link>
      </div>

      <MobileLeadCTA>
        <WhatsAppFAB
          imovel={{ slug: imovel.slug, nome: imovel.nome, bairro: imovel.regiao.nome }}
        />
      </MobileLeadCTA>
    </article>
  );
}

/** O schema so permite paragrafo simples, entao extrair o texto basta. */
function textoDoBloco(bloco: PortableTextBlock): string {
  if (!Array.isArray(bloco.children)) return "";
  return bloco.children
    .map((filho) =>
      typeof filho === "object" && filho && "text" in filho ? String(filho.text) : "",
    )
    .join("");
}
