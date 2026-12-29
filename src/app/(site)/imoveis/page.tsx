import "./catalogo.css";
import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { destaquesCatalogo } from "@/lib/destaques-catalogo";
import { Panorama } from "@/components/ui/Panorama";
import { Catalogo } from "@/components/catalogo/Catalogo";
import { SkeletonCardImovel } from "@/components/ui/Skeleton";
import { JsonLd } from "@/components/seo/JsonLd";
import { buscarConstrutoras, buscarCatalogo, buscarRegioes } from "@/lib/sanity/fetch";
import { site } from "@/lib/site";
import type { CardImovel, RegiaoResumo } from "@/types/imovel";

export const metadata: Metadata = {
  title: "Imóveis à venda no Rio de Janeiro",
  description:
    "Apartamentos Minha Casa Minha Vida no Rio, Niterói, São Gonçalo e Baixada. " +
    "Filtre por bairro, quartos e situação da obra.",
  alternates: { canonical: "/imoveis" },
  openGraph: {
    type: "website",
    locale: site.locale,
    siteName: site.nome,
    title: "Imóveis à venda no Rio de Janeiro",
    description:
      "Apartamentos Minha Casa Minha Vida no Rio, Niterói, São Gonçalo e Baixada. " +
      "Filtre por bairro, quartos e situação da obra.",
    url: "/imoveis",
    images: [{ url: "/opengraph-image", alt: site.nome }],
  },
};

/**
 * Catalogo. Os dados sao buscados no servidor (entram no shell estatico via
 * "use cache") e o filtro roda no cliente sobre a lista ja carregada — zero
 * request por clique.
 *
 * O <Suspense> e obrigatorio: o Catalogo usa `useSearchParams`, que conta como
 * dado de request sob Cache Components. Sem a fronteira, o build quebra.
 */
export default async function PaginaImoveis() {
  const [imoveis, regioes, construtoras] = await Promise.all([
    buscarCatalogo(),
    buscarRegioes(),
    buscarConstrutoras(),
  ]);

  return (
    <>
      <JsonLd
        dados={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "CollectionPage",
              name: "Imóveis à venda no Rio de Janeiro",
              url: `${site.url}/imoveis`,
              description:
                "Apartamentos Minha Casa Minha Vida no Rio, Niterói, São Gonçalo e Baixada. Filtre por bairro, quartos e situação da obra.",
              mainEntity: {
                "@type": "ItemList",
                numberOfItems: imoveis.length,
                itemListElement: imoveis.map((imovel, indice) => ({
                  "@type": "ListItem",
                  position: indice + 1,
                  name: imovel.nome,
                  url: `${site.url}/imovel/${imovel.slug}`,
                })),
              },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Início", item: site.url },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: "Imóveis",
                  item: `${site.url}/imoveis`,
                },
              ],
            },
          ],
        }}
      />
      <Suspense
        fallback={
          <EsqueletoCatalogo
            foto={destaquesCatalogo(imoveis)[0]?.capa.url}
            imoveis={imoveis}
            regioes={regioes}
          />
        }
      >
        <Catalogo imoveis={imoveis} regioes={regioes} construtoras={construtoras} />
      </Suspense>
    </>
  );
}

function EsqueletoCatalogo({
  foto,
  imoveis,
  regioes,
}: {
  foto?: string;
  imoveis: CardImovel[];
  regioes: RegiaoResumo[];
}) {
  return (
    <>
      <header className="capa-interna vitrine-catalogo">
        <Panorama foto={foto} prioridade />
        <div className="container-site cena-catalogo">
          <div>
            <p className="eyebrow flex items-center gap-2">Apartamentos à venda</p>
            <h1 className="titulo-interno">
              Imóveis no <em>Rio e região</em>
            </h1>
          </div>
        </div>
      </header>
      <div className="container-site catalogo-interno py-10">
        <p className="text-noite-300 max-w-3xl text-base leading-relaxed">
          Encontre apartamentos à venda no Rio de Janeiro, Niterói, São Gonçalo e
          Baixada Fluminense. Filtre por bairro, quartos e situação da obra.
        </p>
        <nav aria-label="Regiões com imóveis" className="mt-6">
          <h2 className="text-noite-50 text-lg font-semibold">Imóveis por região</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {regioes.map((regiao) => (
              <li key={regiao.slug}>
                <Link
                  href={`/imoveis/${regiao.slug}`}
                  className="border-noite-700 text-noite-200 hover:text-ouro-300 inline-block rounded-full border px-3 py-1 text-sm"
                >
                  {regiao.nome}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <section aria-labelledby="todos-imoveis" className="mt-8">
          <h2 id="todos-imoveis" className="text-noite-50 text-lg font-semibold">
            Todos os imóveis
          </h2>
          <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
            {imoveis.map((imovel) => (
              <li key={imovel.id}>
                <Link
                  href={`/imovel/${imovel.slug}`}
                  className="text-noite-200 hover:text-ouro-300 text-sm"
                >
                  {imovel.nome}{" "}
                  <span className="text-noite-400">— {imovel.regiao.nome}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <div
          aria-hidden
          className="mt-24 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {[1, 2, 3].map((i) => (
            <SkeletonCardImovel key={i} />
          ))}
        </div>
      </div>
    </>
  );
}
