import "./catalogo.css";
import { Suspense } from "react";
import type { Metadata } from "next";
import { Catalogo } from "@/components/catalogo/Catalogo";
import { SkeletonCardImovel } from "@/components/ui/Skeleton";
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
 * dado de request sob Cache Components. Sem a fronteira, o build quebra.
 */
export default async function PaginaImoveis() {
  const [imoveis, regioes, construtoras] = await Promise.all([
    buscarCatalogo(),
    buscarRegioes(),
    buscarConstrutoras(),
  ]);

  return (
    <Suspense fallback={<EsqueletoCatalogo />}>
      <Catalogo imoveis={imoveis} regioes={regioes} construtoras={construtoras} />
    </Suspense>
  );
}

function EsqueletoCatalogo() {
  return (
    <div aria-hidden>
      <div className="vitrine-catalogo bg-noite-900" />
      <div className="container-site">
        <div className="barra-catalogo" />
        <div className="mt-24 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <SkeletonCardImovel key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
