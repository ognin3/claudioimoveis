import { Panorama } from "@/components/ui/Panorama";
import { buscarImoveis } from "@/lib/sanity/fetch";
import { IconeWhatsApp } from "@/components/ui/IconeWhatsApp";
import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { LeadForm } from "@/components/conversao/LeadForm";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { JsonLd } from "@/components/seo/JsonLd";
import { idCorretor, site } from "@/lib/site";
import { linkWhatsApp } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Contato",
  description:
    "Fale diretamente com o Cláudio sobre apartamentos e lançamentos no Rio de Janeiro.",
  alternates: { canonical: "/contato" },
  openGraph: {
    type: "website",
    locale: site.locale,
    siteName: site.nome,
    title: "Contato",
    description:
      "Fale diretamente com o Cláudio sobre apartamentos e lançamentos no Rio de Janeiro.",
    url: "/contato",
    images: [{ url: "/opengraph-image", alt: site.nome }],
  },
};

export default async function PaginaContato() {
  const imoveis = await buscarImoveis();
  const vista =
    imoveis.find((item) => item.slug === "the-pier-residencial") ?? imoveis[0];
  return (
    <>
      <JsonLd
        dados={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "ContactPage",
              name: "Contato",
              url: `${site.url}/contato`,
              inLanguage: "pt-BR",
              mainEntity: { "@id": idCorretor },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Início", item: site.url },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: "Contato",
                  item: `${site.url}/contato`,
                },
              ],
            },
          ],
        }}
      />
      <section className="capa-interna contato-interno">
        <Panorama foto={vista?.capa?.url} prioridade />
        <div className="container-site grid gap-12 lg:grid-cols-[0.82fr_1.18fr] lg:gap-20">
          <ScrollReveal variante="esquerda">
            <p className="eyebrow">Contato</p>
            <h1 className="titulo-interno mt-5">
              Fale com o <em className="text-ouro-300">Cláudio</em>
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-relaxed text-white/90">
              Qual bairro combina com a sua rotina? Conte o que você procura e eu ajudo a
              comparar imóveis e simular as parcelas.
            </p>

            <address className="mt-10 grid gap-3 not-italic">
              <a
                data-whatsapp="contato"
                href={linkWhatsApp()}
                target="_blank"
                rel="noopener noreferrer"
                className="canal flex min-h-20 items-center gap-4"
              >
                <span className="bg-ouro-300 text-noite-950 grid size-12 shrink-0 place-items-center rounded-full">
                  <IconeWhatsApp className="size-6" />
                </span>
                <span>
                  <span className="block text-sm text-white/85">WhatsApp</span>
                  <span className="text-noite-100 font-sans font-semibold">
                    {site.whatsappExibicao}
                  </span>
                </span>
              </a>
              <a
                href={`mailto:${site.email}`}
                className="canal flex min-h-20 items-center gap-4"
              >
                <span className="bg-ouro-300 text-noite-950 grid size-12 shrink-0 place-items-center rounded-full">
                  <Mail className="size-6" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm text-white/85">E-mail</span>
                  <span className="text-noite-100 block font-sans text-sm font-semibold break-all sm:text-base">
                    {site.email}
                  </span>
                </span>
              </a>
            </address>

            <p className="mt-7 font-sans text-sm text-white/90">
              {site.creci} · Atendimento no Rio e região
            </p>
          </ScrollReveal>

          <ScrollReveal atraso={120} variante="escala">
            <LeadForm
              origem="contato"
              className="bg-noite-950/95 shadow-[var(--shadow-lift)]"
            />
          </ScrollReveal>
        </div>
      </section>
    </>
  );
}
