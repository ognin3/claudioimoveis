import "./catalogo.css";
import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Catalogo, CatalogoVista } from "@/components/catalogo/Catalogo";
import { JsonLd } from "@/components/seo/JsonLd";
import { buscarConstrutoras, buscarCatalogo, buscarRegioes } from "@/lib/sanity/fetch";
import { site } from "@/lib/site";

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
 * dado de request sob Cache Components. Sem a fronteira, o build quebra. O
 * fallback e o proprio catalogo sem filtros, para o HTML ja sair com os imoveis.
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
          <CatalogoVista
            imoveis={imoveis}
            regioes={regioes}
            construtoras={construtoras}
          />
        }
      >
        <Catalogo imoveis={imoveis} regioes={regioes} construtoras={construtoras} />
      </Suspense>
      <ImoveisPorRegiao imoveis={imoveis} regioes={regioes} />
    </>
  );
}

function ImoveisPorRegiao({
  imoveis,
  regioes,
}: {
  imoveis: Awaited<ReturnType<typeof buscarCatalogo>>;
  regioes: Awaited<ReturnType<typeof buscarRegioes>>;
}) {
  return (
    <section
      aria-labelledby="imoveis-por-regiao"
      className="container-site border-noite-800 mt-12 border-t py-12"
    >
      <h2
        id="imoveis-por-regiao"
        className="text-noite-50 text-[length:var(--text-h3)] font-semibold"
      >
        Imóveis por região
      </h2>
      <p className="text-noite-300 mt-4 max-w-3xl text-base leading-relaxed">
        Todos os empreendimentos do catálogo, organizados por bairro ou cidade.
      </p>
      <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {regioes.map((regiao) => {
          const daRegiao = imoveis.filter((imovel) => imovel.regiao.slug === regiao.slug);
          return (
            <div key={regiao.slug}>
              <h3 className="text-noite-50 font-sans text-base font-semibold">
                <Link
                  href={`/imoveis/${regiao.slug}`}
                  prefetch={false}
                  className="hover:text-ouro-300 inline-block py-1.5"
                >
                  {regiao.nome}
                </Link>
              </h3>
              <ul className="mt-1">
                {daRegiao.map((imovel) => (
                  <li key={imovel.id}>
                    <Link
                      href={`/imovel/${imovel.slug}`}
                      prefetch={false}
                      className="text-noite-300 hover:text-ouro-300 inline-block py-1.5 text-sm"
                    >
                      {imovel.nome}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
