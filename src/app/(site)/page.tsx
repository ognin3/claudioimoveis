import { fotoImovel } from "@/lib/sanity/fotos";
import Image from "next/image";
import Link from "next/link";
import type { Metadata, Route } from "next";
import { ArrowRight, ArrowUpRight, BadgeCheck, Plus } from "lucide-react";
import { Vitrine } from "@/components/inicio/Vitrine";
import { Busca } from "@/components/inicio/Busca";
import { IconeWhatsApp } from "@/components/ui/IconeWhatsApp";
import { buttonClasses } from "@/components/ui/Button";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { CardImovel } from "@/components/imovel/CardImovel";
import { LeadForm } from "@/components/conversao/LeadForm";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  buscarImoveis,
  buscarConfiguracoes,
  buscarImoveisDestaque,
  buscarRegioes,
} from "@/lib/sanity/fetch";
import { linkWhatsApp } from "@/lib/whatsapp";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: site.locale,
    siteName: site.nome,
    title: `${site.nome} — Apartamentos Minha Casa Minha Vida no Rio de Janeiro`,
    description: site.descricaoCurta,
    url: "/",
    images: [{ url: "/opengraph-image", alt: site.nome }],
  },
};

export default async function Home() {
  const [destaques, regioes, configuracoes, imoveis] = await Promise.all([
    buscarImoveisDestaque(),
    buscarRegioes(),
    buscarConfiguracoes(),
    buscarImoveis(),
  ]);

  // Priorize vistas horizontais com espaço para o título à esquerda.
  // Se um imóvel sair do ar, a vitrine é preenchida pelos lançamentos publicados.
  const selecao = [
    "the-pier-residencial",
    "saudosa-praca-onze-residencial",
    "alto-sao-cristovao",
  ];
  const porSlug = new Map([...imoveis, ...destaques].map((i) => [i.slug, i]));
  const cenas = [
    ...new Set([...selecao, ...destaques.map((i) => i.slug), ...porSlug.keys()]),
  ]
    .flatMap((slug) => {
      const item = porSlug.get(slug);
      if (!item) return [];
      const foto = item.imagemHero?.url ? item.imagemHero : item.capa;
      return foto?.url ? [{ nome: item.nome, slug, bairro: item.regiao.nome, foto }] : [];
    })
    .slice(0, 3);
  const perguntas = perguntasFrequentes;
  const regioesDestaque = [...regioes]
    .sort((a, b) => (b.total ?? 0) - (a.total ?? 0))
    .slice(0, 6);
  const fotoClaudio = configuracoes?.fotoCorretor;

  return (
    <>
      <JsonLd
        dados={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebSite",
              name: site.nome,
              url: site.url,
              inLanguage: "pt-BR",
              description: site.descricaoCurta,
            },
            {
              "@type": "RealEstateAgent",
              name: site.nome,
              url: site.url,
              description: site.bio,
              telephone: `+${site.whatsapp}`,
              email: site.email,
              identifier: site.creci,
              areaServed: [
                { "@type": "City", name: "Rio de Janeiro" },
                { "@type": "City", name: "Niterói" },
                { "@type": "City", name: "Nova Iguaçu" },
                { "@type": "AdministrativeArea", name: "Baixada Fluminense" },
              ],
              knowsAbout: [
                "Minha Casa Minha Vida",
                "financiamento imobiliário",
                "apartamentos no Rio de Janeiro",
                "lançamentos imobiliários",
              ],
              sameAs: [site.instagram],
            },
            {
              "@type": "FAQPage",
              mainEntity: perguntas.map((item) => ({
                "@type": "Question",
                name: item.pergunta,
                acceptedAnswer: { "@type": "Answer", text: item.resposta },
              })),
            },
          ],
        }}
      />

      <section className="abertura relative isolate -mt-20">
        <div className="container-site">
          <Vitrine cenas={cenas}>
            <div className="motion-hero-item">
              <p className="eyebrow text-ouro-300">Minha Casa Minha Vida</p>
              <h1 className="titulo-capa mt-5">
                Seu novo lar no <em className="text-ouro-300 block">Rio de Janeiro.</em>
              </h1>
              <p className="text-noite-100 mt-5 max-w-[30rem] text-base leading-relaxed sm:text-lg">
                Apartamentos na planta e prontos para morar no Rio, em Niterói, São
                Gonçalo e na Baixada Fluminense.
              </p>
            </div>
          </Vitrine>
          <Busca regioes={regioes} />
        </div>
      </section>

      {(destaques.length || imoveis.length) > 0 && (
        <section
          className="container-site pt-12 sm:pt-16"
          aria-labelledby="titulo-destaques"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 id="titulo-destaques" className="titulo-secao">
              Imóveis em destaque
            </h2>
            <Link href="/imoveis" className="link-seta shrink-0">
              Ver todos<span className="hidden sm:inline">&nbsp;os imóveis</span>
              <ArrowRight aria-hidden />
            </Link>
          </div>
          <div className="mt-7 grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {(destaques.length ? destaques : imoveis.slice(0, 6)).map((imovel) => (
              <CardImovel key={imovel.id} imovel={imovel} />
            ))}
          </div>
        </section>
      )}

      <section
        id="regioes"
        className="container-site my-20 md:my-28"
        aria-labelledby="titulo-regioes"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Rio de Janeiro e região</p>
            <h2 id="titulo-regioes" className="titulo-secao mt-4">
              Onde você quer morar?
            </h2>
          </div>
          <Link href="/imoveis" className="link-seta">
            Explorar o catálogo
            <ArrowRight aria-hidden />
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
          {regioesDestaque.map((r) => {
            const foto = imoveis.find(
              (i) => i.regiao.slug === r.slug && i.capa?.url,
            )?.capa;
            return (
              <Link
                href={`/imoveis/${r.slug}` as Route}
                key={r.slug}
                className="group bg-noite-800 relative isolate flex aspect-square flex-col justify-end overflow-hidden rounded-2xl p-4 sm:aspect-video sm:p-6"
              >
                {foto && (
                  <Image
                    src={fotoImovel(foto.url, "cartao")}
                    alt=""
                    fill
                    sizes="(min-width: 1400px) 414px, (min-width: 768px) 30vw, 48vw"
                    quality={75}
                    className="motion-gallery-image -z-20 object-cover"
                  />
                )}
                <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/95 via-black/50 to-black/5" />
                <ArrowUpRight
                  className="group-hover:bg-ouro-300 group-hover:text-noite-950 absolute top-3 right-3 size-8 rounded-full border border-white/35 bg-black/45 p-1.5 text-white transition"
                  aria-hidden
                />
                <h3 className="text-xl leading-tight sm:text-3xl">{r.nome}</h3>
                <p className="text-noite-100 mt-1 text-xs sm:text-sm">
                  {r.total} {r.total === 1 ? "imóvel" : "imóveis"}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="bg-noite-900 border-noite-800 border-y">
        <div className="container-site grid items-center gap-9 py-14 sm:py-20 md:grid-cols-[.82fr_1.18fr] md:gap-[8%]">
          <figure className="bg-noite-800 relative mx-auto h-[23rem] w-full max-w-md overflow-hidden rounded-2xl sm:h-[32rem]">
            {fotoClaudio ? (
              <Image
                src={fotoClaudio.url}
                alt="Cláudio, corretor de imóveis"
                fill
                sizes="(min-width:768px) 440px, 90vw"
                quality={90}
                className="object-cover object-[center_39%]"
              />
            ) : (
              <span className="text-ouro-300 font-display grid size-full place-items-center text-9xl">
                C
              </span>
            )}
            <figcaption className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/90 to-transparent p-6 pt-20">
              <span className="font-display text-noite-50 text-3xl">{site.nome}</span>
              <span className="text-ouro-300 mt-1 flex items-center gap-1.5 text-sm">
                <BadgeCheck aria-hidden className="size-4" />
                {site.creci}
              </span>
            </figcaption>
          </figure>
          <ScrollReveal>
            <p className="eyebrow">Atendimento direto</p>
            <h2 className="titulo-secao my-5">Da primeira visita às chaves</h2>
            <p className="max-w-xl leading-relaxed">
              Eu sou o Cláudio. Acompanho cada etapa da compra do seu apartamento, sem
              custo adicional para você.
            </p>
            <ol className="divide-noite-700 border-noite-700 my-7 divide-y border-y">
              {[
                "Seleciono os imóveis de acordo com sua rotina e seu orçamento.",
                "Simulo a entrada, as parcelas e as possibilidades de subsídio.",
                "Acompanho as visitas, a proposta e a documentação.",
              ].map((passo, i) => (
                <li key={passo} className="text-noite-200 flex items-baseline gap-5 py-4">
                  <span className="font-display text-ouro-400 text-xl italic" aria-hidden>
                    0{i + 1}
                  </span>
                  {passo}
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
              <a
                href={linkWhatsApp()}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses("primary")}
              >
                <IconeWhatsApp className="size-5" />
                Falar com Cláudio
              </a>
              <Link href="/sobre" className="link-seta">
                Sobre mim
                <ArrowRight aria-hidden />
              </Link>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <section className="container-site grid gap-9 py-20 md:grid-cols-[.8fr_1.2fr] md:gap-16 md:py-28">
        <div>
          <p className="eyebrow">Dúvidas frequentes</p>
          <h2 className="titulo-secao mt-4">Minha Casa Minha Vida</h2>
        </div>
        <div className="divide-noite-700 border-noite-700 divide-y border-y">
          {perguntas.map((item) => (
            <details key={item.pergunta} className="group py-5">
              <summary className="text-noite-100 hover:text-ouro-300 flex items-center justify-between gap-4 font-semibold">
                {item.pergunta}
                <Plus
                  className="text-ouro-400 size-5 shrink-0 transition-transform group-open:rotate-45"
                  aria-hidden
                />
              </summary>
              <p className="text-noite-300 mt-3 max-w-xl leading-relaxed">
                {item.resposta}
              </p>
            </details>
          ))}
        </div>
      </section>

      <section className="bg-noite-900">
        <div className="container-site grid items-center gap-10 py-16 md:py-24 lg:grid-cols-[.9fr_1.1fr] lg:gap-20">
          <div>
            <p className="eyebrow">Simulação gratuita</p>
            <h2 className="titulo-secao mt-4">
              Quanto ficaria a parcela do seu apartamento?
            </h2>
            <p className="mt-5 max-w-md leading-relaxed">
              Deixe seu contato para conversar com o Cláudio sobre entrada, FGTS e opções
              de financiamento para a sua renda.
            </p>
          </div>
          <LeadForm className="bg-noite-950" />
        </div>
      </section>
    </>
  );
}

const perguntasFrequentes = [
  {
    pergunta: "Quem pode comprar pelo Minha Casa Minha Vida?",
    resposta:
      "O enquadramento depende da renda familiar, do imóvel e das regras vigentes no momento da análise. O Cláudio confere seu perfil e indica as opções compatíveis, sem compromisso.",
  },
  {
    pergunta: "Posso usar meu FGTS na compra do apartamento?",
    resposta:
      "Em muitos casos, sim. O uso do FGTS depende das regras do financiamento e da situação do comprador e do imóvel. A análise individual confirma se ele pode compor a entrada ou reduzir o saldo.",
  },
  {
    pergunta: "Preciso ter todo o valor da entrada?",
    resposta:
      "Não necessariamente. Algumas construtoras permitem parcelar parte da entrada durante a obra, mas as condições variam por empreendimento e perfil de crédito.",
  },
  {
    pergunta: "Como descubro se tenho direito a subsídio?",
    resposta:
      "O valor possível depende da renda, da composição familiar, da cidade e das regras atuais do programa. Uma simulação com seus dados mostra a condição real, sem prometer valor antes da análise.",
  },
  {
    pergunta: "Onde ficam os imóveis atendidos pelo Cláudio?",
    resposta:
      "Há opções no Rio de Janeiro, Porto Maravilha, São Cristóvão, Zona Norte, Zona Oeste, Niterói e Baixada Fluminense. O catálogo mostra apenas empreendimentos publicados e sujeitos à disponibilidade.",
  },
  {
    pergunta: "O atendimento do corretor tem custo para o comprador?",
    resposta:
      "Não. A orientação sobre escolha do imóvel, simulação e documentação não gera cobrança adicional para o comprador. A construtora remunera o corretor.",
  },
] as const;
