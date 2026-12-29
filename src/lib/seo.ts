import type { ImovelCompleto, ZonaSlug } from "@/types/imovel";
import { listarEmPortugues } from "./utils.ts";

/**
 * Textos de busca (title, description e perguntas) montados so com campos que
 * existem no imovel. Campo vazio some da frase. Nunca citar preco, subsidio,
 * prazo ou promessa aqui.
 */

const MAX_TITULO = 60;
const MAX_DESCRICAO = 155;

type DadosImovel = Pick<
  ImovelCompleto,
  | "nome"
  | "quartos"
  | "regiao"
  | "construtora"
  | "areaMin"
  | "areaMax"
  | "vagasMax"
  | "diferenciais"
  | "locais"
  | "seo"
>;

/** So os nomes que pedem artigo. Os demais usam "em". */
const PREPOSICOES: Record<string, "no" | "na"> = {
  Centro: "no",
  "Centro de Niterói": "no",
  "Imperial de São Cristóvão": "no",
  "Porto Maravilha": "no",
  Recreio: "no",
  "Recreio dos Bandeirantes": "no",
  "Santo Cristo": "no",
  "Barra da Tijuca": "na",
  Gamboa: "na",
  Taquara: "na",
  Tijuca: "na",
  "Zona Norte": "na",
  "Zona Oeste": "na",
  "Zona Portuária": "na",
  "Baixada Fluminense": "na",
};

export function preposicaoDe(lugar: string): "em" | "no" | "na" {
  return PREPOSICOES[lugar] ?? "em";
}

/** "Santo Cristo" => "no Santo Cristo"; "Irajá" => "em Irajá". */
export function emLugar(lugar: string): string {
  return `${preposicaoDe(lugar)} ${lugar}`;
}

/** Na Baixada cada regiao cadastrada ja e uma cidade, entao nao ha o que somar. */
const CIDADES: Record<ZonaSlug, string | null> = {
  "zona-portuaria": "Rio de Janeiro",
  "zona-norte": "Rio de Janeiro",
  "zona-oeste": "Rio de Janeiro",
  centro: "Rio de Janeiro",
  niteroi: "Niterói",
  "sao-goncalo": "São Gonçalo",
  "baixada-fluminense": null,
};

/** "no Santo Cristo, Rio de Janeiro", sem repetir "Centro de Niterói, Niterói". */
function bairroECidade({ nome, zona }: DadosImovel["regiao"]): string {
  const cidade = CIDADES[zona];
  return cidade && !nome.includes(cidade) ? `${emLugar(nome)}, ${cidade}` : emLugar(nome);
}

function numeroDeQuartos(quartos: readonly number[]): string {
  const numeros = quartos.filter((q) => q > 0).sort((a, b) => a - b);
  if (!numeros.length) return "";
  return `${listarEmPortugues(numeros.map(String))} ${numeros.at(-1) === 1 ? "quarto" : "quartos"}`;
}

/** `[0, 1, 2]` => "studios e apartamentos de 1 e 2 quartos". */
function tiposDeUnidade(quartos: readonly number[]): string {
  const numero = numeroDeQuartos(quartos);
  const apartamentos = numero ? `apartamentos de ${numero}` : "";
  if (!quartos.includes(0)) return apartamentos || "apartamentos";
  return apartamentos ? `studios e ${apartamentos}` : "studios";
}

/** O travessao do nome cadastrado chega aqui como virgula ("JV, Jerônimo da Veiga"). */
function nomeDaConstrutora(nome: string): string {
  return nome.replace(/^([^,]+), (.+)$/, "$1 ($2)");
}

function areaPrivativa({ areaMin, areaMax }: DadosImovel): string {
  if (!areaMin) return "";
  const min = areaMin.toLocaleString("pt-BR");
  if (!areaMax || areaMax === areaMin) return `${min} m²`;
  return `${min} a ${areaMax.toLocaleString("pt-BR")} m²`;
}

function vagas({ vagasMax }: DadosImovel): string {
  if (!vagasMax) return "";
  return vagasMax === 1 ? "1 vaga de garagem" : `até ${vagasMax} vagas de garagem`;
}

const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

/**
 * Se passar do limite saem primeiro os quartos e depois a cidade. Bairro e nome
 * ficam sempre, mesmo quando sozinhos ja passam do limite.
 */
export function tituloDoImovel(imovel: DadosImovel, nomeDoSite: string): string {
  if (imovel.seo?.titulo) return imovel.seo.titulo;

  const { nome, quartos, regiao } = imovel;
  const tipo = quartos.length && quartos.every((q) => q === 0) ? "Studio" : "Apartamento";
  const local = bairroECidade(regiao);
  const opcoes = [
    `${maiuscula(tiposDeUnidade(quartos))} ${local}: ${nome}`,
    `${tipo} ${local}: ${nome}`,
    `${tipo} ${emLugar(regiao.nome)}: ${nome}`,
  ];
  const limite = MAX_TITULO - ` | ${nomeDoSite}`.length;
  return opcoes.find((titulo) => titulo.length <= limite) ?? opcoes[2];
}

/** `fase` e o rotulo do status ("Lançamento", "Em obras", "Pronto para morar"). */
export function descricaoDoImovel(imovel: DadosImovel, fase: string): string {
  if (imovel.seo?.descricao) return imovel.seo.descricao;

  const construtora = nomeDaConstrutora(imovel.construtora.nome);
  const inicio = `${imovel.nome}, da ${construtora}: ${tiposDeUnidade(imovel.quartos)} ${bairroECidade(imovel.regiao)}.`;
  const detalhes = [
    areaPrivativa(imovel),
    vagas(imovel),
    ...(imovel.diferenciais ?? []).map((item) => item.toLocaleLowerCase("pt-BR")),
  ]
    .filter(Boolean)
    .slice(0, 5);

  // Tira um detalhe por vez, do fim para o comeco, ate caber.
  for (let total = detalhes.length; total >= 0; total--) {
    const lista = listarEmPortugues(detalhes.slice(0, total));
    const texto = `${inicio} ${fase}${lista ? ` com ${lista}` : ""}.`;
    if (texto.length <= MAX_DESCRICAO) return texto;
  }
  return inicio;
}

export type Pergunta = { pergunta: string; resposta: string };

/** A mesma lista alimenta a tela e o JSON-LD. Sem o dado, a pergunta nao entra. */
export function perguntasDoImovel(
  imovel: DadosImovel,
  fase: string,
  whatsapp: string,
): Pergunta[] {
  const { nome, quartos } = imovel;
  const endereco = imovel.locais?.find((l) => l.tipo === "empreendimento")?.endereco;
  const area = areaPrivativa(imovel);
  const vaga = vagas(imovel);

  const perguntas: Array<Pergunta | false> = [
    !!endereco && {
      pergunta: `Onde fica o empreendimento ${nome}?`,
      resposta: `O endereço é ${endereco.replace(/\.$/, "")}.`,
    },
    quartos.length > 0 && {
      pergunta: `Quais são as opções de apartamento do empreendimento ${nome}?`,
      resposta: `O empreendimento tem ${tiposDeUnidade(quartos)}${area ? `, com ${area} de área privativa` : ""}.`,
    },
    !!vaga && {
      pergunta: `O empreendimento ${nome} tem vaga de garagem?`,
      resposta: `Sim, há opções com ${vaga}. Confirme com o Cláudio qual apartamento inclui a vaga.`,
    },
    {
      pergunta: `Qual é a construtora e em que fase está o empreendimento ${nome}?`,
      resposta: `A construtora é a ${nomeDaConstrutora(imovel.construtora.nome)}. Fase atual: ${fase.toLocaleLowerCase("pt-BR")}.`,
    },
    {
      pergunta: `Como saber as condições do empreendimento ${nome}?`,
      resposta: `Fale com o Cláudio no WhatsApp ${whatsapp}. Ele confirma a disponibilidade e as condições direto com você.`,
    },
  ];
  return perguntas.filter((item) => item !== false);
}

export function jsonLdPerguntas(perguntas: Pergunta[]) {
  return {
    "@type": "FAQPage",
    mainEntity: perguntas.map(({ pergunta, resposta }) => ({
      "@type": "Question",
      name: pergunta,
      acceptedAnswer: { "@type": "Answer", text: resposta },
    })),
  };
}
