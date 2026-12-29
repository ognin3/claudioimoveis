import { FotosCartao } from "@/components/catalogo/FotosCartao";
import { FotoProxima } from "@/components/imovel/FotoProxima";
import { fotoImovel } from "@/lib/sanity/fotos";
import { Favorito } from "./Favorito";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BedDouble, Camera, Car, MapPin, Ruler } from "lucide-react";
import { BadgeStatus } from "@/components/ui/Badge";
import { LeadCaptureButton } from "@/components/conversao/LeadCaptureButton";
import { descreverQuartos } from "@/lib/utils";
import type { CardImovel as TipoCard } from "@/types/imovel";

export function CardImovel({
  imovel,
  prioridade = false,
  nivelTitulo = "h3",
  sizes = "(min-width: 1400px) and (min-resolution: 1.5dppx) 411px, (min-width: 1024px) and (min-resolution: 1.5dppx) 30vw, (min-width: 1024px) 640px, (min-width: 640px) 52vw, calc(100vw - 40px)",
}: {
  imovel: TipoCard;
  /** Ligar apenas nos primeiros cards visiveis: eles costumam ser o LCP. */
  prioridade?: boolean;
  sizes?: string;
  /** No catalogo o card vem logo depois do h1; em secoes, depois de um h2. */
  nivelTitulo?: "h2" | "h3";
}) {
  const Titulo = nivelTitulo;
  const area =
    imovel.areaMin && imovel.areaMax && imovel.areaMin !== imovel.areaMax
      ? `${imovel.areaMin.toLocaleString("pt-BR")} a ${imovel.areaMax.toLocaleString("pt-BR")} m²`
      : imovel.areaMin
        ? `${imovel.areaMin.toLocaleString("pt-BR")} m²`
        : null;

  const quantidade = imovel.totalFotos ? imovel.totalFotos + 1 : 0;
  const vagas = imovel.vagasMax ?? null;

  return (
    <article className="cartao-imovel group border-noite-700/80 bg-noite-900 hover:border-ouro-400/45 relative flex h-full min-w-0 flex-col overflow-hidden rounded-[length:var(--radius-card)] border transition-colors">
      <div className="bg-noite-800 relative aspect-[1.64] overflow-hidden">
        <FotoProxima prioridade={prioridade}>
          <Image
            src={fotoImovel(imovel.capa.url, "cartao")}
            alt={imovel.capa.alt ?? ""}
            fill
            sizes={sizes}
            loading={prioridade ? "eager" : "lazy"}
            fetchPriority={prioridade ? "high" : undefined}
            quality={86}
            className="motion-gallery-image object-cover"
          />
        </FotoProxima>
        {imovel.amostras && <FotosCartao imovel={imovel} sizes={sizes} />}
        <div className="absolute top-4 left-4">
          <BadgeStatus status={imovel.status} />
        </div>
        {quantidade ? (
          <span className="absolute right-4 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 text-xs font-medium text-white backdrop-blur">
            <Camera className="size-3.5" aria-hidden />
            {quantidade}
          </span>
        ) : null}
      </div>
      <Favorito
        slug={imovel.slug}
        nome={imovel.nome}
        className="absolute top-3 right-3 z-10"
      />
      <div className="flex flex-1 flex-col p-5">
        <p className="text-noite-300 flex items-center gap-1.5 text-xs font-medium">
          <MapPin className="text-ouro-400 size-4 shrink-0" aria-hidden />
          <span>{imovel.regiao.nome}</span>
          <span aria-hidden>·</span>
          <span className="truncate">{imovel.construtora.nome}</span>
        </p>
        <Titulo className="font-display mt-2 text-[1.45rem] leading-tight font-medium tracking-tight">
          <Link
            prefetch={false}
            href={`/imovel/${imovel.slug}`}
            className="group-hover:text-ouro-200 flex justify-between gap-2 after:absolute after:inset-0"
          >
            {imovel.nome}
            <ArrowUpRight
              className="text-ouro-400 mt-1 size-5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden
            />
          </Link>
        </Titulo>
        {imovel.chamada && (
          <p className="text-noite-400 mt-2 line-clamp-2 text-sm leading-relaxed">
            {imovel.chamada}
          </p>
        )}
        <dl className="text-noite-200 mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-5 text-sm">
          {imovel.quartos.length > 0 && (
            <Spec
              Icone={BedDouble}
              rotulo="Quartos"
              valor={descreverQuartos(imovel.quartos)}
            />
          )}
          {area && <Spec Icone={Ruler} rotulo="Área" valor={area} />}
          {vagas ? (
            <Spec
              Icone={Car}
              rotulo="Vagas"
              valor={`${vagas} vaga${vagas > 1 ? "s" : ""}`}
            />
          ) : null}
        </dl>
        <div className="border-noite-700 mt-5 border-t pt-3">
          <LeadCaptureButton
            origem="card"
            imovel={{
              id: imovel.id,
              slug: imovel.slug,
              nome: imovel.nome,
              bairro: imovel.regiao.nome,
            }}
            rotulo="Consulte condições"
            className="text-ouro-400 hover:text-ouro-200 relative z-10 w-full justify-between bg-transparent px-0 text-sm hover:bg-transparent"
          />
        </div>
      </div>
    </article>
  );
}

function Spec({
  Icone,
  rotulo,
  valor,
}: {
  Icone: React.ComponentType<{ className?: string }>;
  rotulo: string;
  valor: string;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <Icone className="text-noite-500 size-4 shrink-0" />
      <dt className="sr-only">{rotulo}</dt>
      <dd className="whitespace-nowrap">{valor}</dd>
    </div>
  );
}
