import { Panorama } from "@/components/ui/Panorama";
import { IconeWhatsApp } from "@/components/ui/IconeWhatsApp";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { buscarConfiguracoes, buscarImoveis } from "@/lib/sanity/fetch";
import { JsonLd } from "@/components/seo/JsonLd";
import { idCorretor, site } from "@/lib/site";
import { linkWhatsApp } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Sobre o Cláudio",
  description:
    "Conheça Cláudio, corretor credenciado no Rio de Janeiro e especialista em imóveis Minha Casa Minha Vida.",
  alternates: { canonical: "/sobre" },
  openGraph: {
    type: "website",
    locale: site.locale,
    siteName: site.nome,
    title: "Sobre o Cláudio",
    description:
      "Conheça Cláudio, corretor credenciado no Rio de Janeiro e especialista em imóveis Minha Casa Minha Vida.",
    url: "/sobre",
    images: [{ url: "/opengraph-image", alt: site.nome }],
  },
};

export default async function PaginaSobre() {
  const [configuracoes, imoveis] = await Promise.all([
    buscarConfiguracoes(),
    buscarImoveis(),
  ]);
  const vista =
    imoveis.find((item) => item.slug === "the-pier-residencial") ?? imoveis[0];
  const foto = configuracoes?.fotoCorretor;

  return (
    <>
      <JsonLd
        dados={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "AboutPage",
              name: "Sobre o Cláudio",
              url: `${site.url}/sobre`,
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
                  name: "Sobre o Cláudio",
                  item: `${site.url}/sobre`,
                },
              ],
            },
          ],
        }}
      />
      <section className="perfil relative isolate overflow-hidden py-14 sm:py-20">
        <div className="container-site grid items-center gap-12 lg:grid-cols-[1.1fr_0.72fr] lg:gap-20">
          <ScrollReveal variante="esquerda">
            <p className="text-ouro-400 font-sans text-sm font-semibold tracking-[0.16em] uppercase">
              Corretor de imóveis · {site.creci}
            </p>
            <h1 className="titulo-interno mt-5">
              Olá, eu sou o <em className="text-ouro-300">Cláudio.</em>
            </h1>
            <p className="text-noite-300 mt-7 max-w-2xl text-lg leading-relaxed">
              {configuracoes?.sobreTexto || site.bio}
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <a
                data-whatsapp="sobre"
                href={linkWhatsApp()}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses("primary", "md")}
              >
                <IconeWhatsApp className="size-4" />
                Conversar com o Cláudio
              </a>
              <Link href="/imoveis" className={buttonClasses("outline", "md")}>
                Conhecer os imóveis
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </ScrollReveal>

          <ScrollReveal atraso={120} variante="escala">
            <figure className="retrato bg-noite-900 relative mx-auto aspect-[4/5] max-w-md overflow-hidden">
              {foto ? (
                <Image
                  src={foto.url}
                  alt="Cláudio, corretor de imóveis no Rio de Janeiro"
                  fill
                  sizes="(min-width: 1024px) 420px, 80vw"
                  quality={90}
                  placeholder={foto.lqip ? "blur" : "empty"}
                  blurDataURL={foto.lqip ?? undefined}
                  className="object-cover object-[center_39%]"
                />
              ) : (
                <div className="from-noite-800 to-noite-950 grid h-full place-items-center bg-gradient-to-br">
                  <span className="text-ouro-400/80 font-display text-8xl font-semibold">
                    C
                  </span>
                </div>
              )}
              <figcaption className="from-noite-950 absolute inset-x-0 bottom-0 bg-gradient-to-t to-transparent p-6 pt-20">
                <p className="font-display text-noite-50 text-xl font-semibold">
                  {site.nome}
                </p>
                <p className="text-noite-300 mt-1 text-sm">{site.creci}</p>
              </figcaption>
            </figure>
          </ScrollReveal>
        </div>
      </section>

      <section className="border-noite-800 bg-noite-900/50 border-y py-20 sm:py-24">
        <div className="container-site grid gap-12 lg:grid-cols-[0.72fr_1.28fr] lg:gap-20">
          <ScrollReveal>
            <p className="eyebrow">Como é o atendimento</p>
            <h2 className="titulo-interno subtitulo mt-4">
              Da primeira conversa <em>às chaves.</em>
            </h2>
            <p className="text-noite-400 mt-4 leading-relaxed">
              Cada família tem uma renda, uma rotina e um objetivo. Por isso, o ponto de
              partida é entender seu momento e mostrar apenas opções que façam sentido.
            </p>
          </ScrollReveal>

          <ol className="etapas">
            <Etapa numero="01" titulo="Entender o que cabe no seu plano">
              Conversa direta sobre região, renda, entrada, FGTS e prazo para comprar.
            </Etapa>
            <Etapa numero="02" titulo="Comparar os empreendimentos certos">
              Fotos, plantas, lazer, localização e estágio da obra explicados sem pressa.
            </Etapa>
            <Etapa numero="03" titulo="Acompanhar até a assinatura">
              Apoio na simulação, proposta e documentação, sempre com o mesmo corretor.
            </Etapa>
          </ol>
        </div>
      </section>

      <section className="capa-interna convite">
        <Panorama foto={vista?.capa?.url} />
        <div className="container-site">
          <p className="eyebrow flex items-center gap-2">
            <BadgeCheck className="size-5" aria-hidden /> Corretor credenciado ·{" "}
            {site.creci}
          </p>
          <h2 className="titulo-interno mt-6">
            Vamos marcar <em>uma visita?</em>
          </h2>
          <p className="mt-5 max-w-xl leading-relaxed text-white/90">
            Acompanho você na escolha do imóvel, na visita e na documentação. O
            atendimento é gratuito para quem compra.
          </p>
          <a
            data-whatsapp="sobre"
            href={linkWhatsApp()}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClasses("primary", "lg", "mt-8")}
          >
            <IconeWhatsApp className="size-5" /> Falar com Cláudio
          </a>
        </div>
      </section>
    </>
  );
}

function Etapa({
  numero,
  titulo,
  children,
}: {
  numero: string;
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <li className="border-noite-800 grid gap-2 border-b py-7 first:pt-0 last:border-0 last:pb-0 sm:grid-cols-[3rem_1fr] sm:gap-6">
      <span className="text-ouro-300 font-display text-4xl italic" aria-hidden>
        {numero}
      </span>
      <div>
        <h3 className="text-xl font-semibold">{titulo}</h3>
        <p className="text-noite-400 mt-2 leading-relaxed">{children}</p>
      </div>
    </li>
  );
}
