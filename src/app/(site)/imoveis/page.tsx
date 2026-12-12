import { Suspense } from "react";
import type { Metadata } from "next";
import { Catalogo } from "@/components/catalogo/Catalogo";
import { SkeletonCardImovel } from "@/components/ui/Skeleton";
import { buscarConstrutoras, buscarImoveis, buscarRegioes } from "@/lib/sanity/fetch";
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
    buscarImoveis(),
    buscarRegioes(),
    buscarConstrutoras(),
  ]);

  return (
    <Suspense fallback={<EsqueletoCatalogo />}>
      <Catalogo imoveis={imoveis} regioes={regioes} construtoras={construtoras} />
    </Suspense>
  );
}

/** Espelha o layout real (sidebar + grade) para nao haver salto ao hidratar. */
function EsqueletoCatalogo() {
  return (
    <div className="container-site py-5 sm:py-8">
      <div className="bg-noite-800/70 hidden h-4 w-32 animate-pulse rounded sm:block" />
      <div className="bg-noite-800/70 h-11 w-3/4 animate-pulse rounded-lg sm:mt-7 sm:h-20" />
      <div className="mt-4 sm:mt-7 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-7">
        <div className="border-noite-800 bg-noite-900 hidden h-[32rem] animate-pulse rounded-[length:var(--radius-card)] border lg:block" />
        <div>
          <div className="bg-noite-800/70 h-20 w-72 max-w-full animate-pulse rounded-lg sm:h-11" />
          <div className="mt-6 grid gap-5 sm:grid-cols-2 min-[87.5rem]:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCardImovel key={i} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
