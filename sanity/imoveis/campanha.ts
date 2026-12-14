export type Foto = {
  asset?: { _ref?: string };
  alt?: string;
  _key?: string;
  hotspot?: { x: number; y: number };
};
type Opcao = { rotulo?: string; quartos?: number; areaPrivativa?: number };
export type Cadastro = {
  nome?: string;
  slug?: { current?: string };
  regiao?: { _ref?: string };
  construtora?: { _ref?: string };
  status?: string;
  publicado?: boolean;
  chamada?: string;
  descricao?: unknown[];
  diferenciais?: string[];
  capa?: Foto;
  galeria?: Foto[];
  tipologias?: Opcao[];
  textoLegal?: string;
};
export const modelos = ["Apresentação", "Planta", "Visita"] as const;
export const formatos = ["Feed", "Stories"] as const;
export type Modelo = (typeof modelos)[number];
export type Formato = (typeof formatos)[number];
const fases: Record<string, string> = {
  lancamento: "Lançamento",
  obras: "Em obras",
  pronto: "Pronto para morar",
};
export function limpar(texto?: string) {
  return (texto ?? "")
    .replace(/\s*[\u2013\u2014]\s*/g, ", ")
    .replace(/\s+/g, " ")
    .trim();
}
export function slugDe(nome: string) {
  return nome
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 80)
    .replace(/^-|-$/g, "");
}
export function opcoes(d: Cadastro) {
  return (d.tipologias ?? []).filter(
    (t) => Number.isInteger(t.quartos) && t.quartos! >= 0 && t.quartos! <= 5,
  );
}
export function pendencias(d: Cadastro) {
  const itens = [
    [limpar(d.nome), "Nome"],
    [d.status && fases[d.status], "Situação da obra"],
    [d.regiao?._ref, "Região"],
    [d.construtora?._ref, "Construtora"],
    [
      opcoes(d).length && opcoes(d).every((t) => limpar(t.rotulo)),
      "Planta com quartos e nome",
    ],
    [d.capa?.asset?._ref, "Capa"],
    [d.slug?.current, "Link"],
  ] as const;
  return itens.filter(([ok]) => !ok).map(([, rotulo]) => rotulo);
}

export function resumo(d: Cadastro, bairro: string, indice = 0) {
  const nome = limpar(d.nome);
  const regiao = limpar(bairro);
  const fase = fases[d.status ?? ""] ?? "";
  const plantas = opcoes(d);
  const planta = plantas[indice] ?? plantas[0];
  const qtd = planta?.quartos;
  const quartos =
    qtd === undefined
      ? ""
      : qtd === 0
        ? "Studio"
        : qtd === 1
          ? "1 quarto"
          : `${qtd} quartos`;
  const area =
    planta?.areaPrivativa && planta.areaPrivativa > 0
      ? `${planta.areaPrivativa.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} m²`
      : "";
  const diferenciais = [
    ...new Set((d.diferenciais ?? []).map(limpar).filter(Boolean)),
  ].slice(0, 3);
  const local = regiao ? `em ${regiao}` : "";
  const tipo =
    qtd === 0 ? "Studio" : quartos ? `Apartamento de ${quartos}` : "Apartamento";
  const chamada = `${tipo} ${local}`.trim();
  const opcao = `${tipo}${area ? ` com ${area}` : ""}`;
  const lazer = diferenciais.length
    ? `Entre os diferenciais, ${new Intl.ListFormat("pt-BR").format(diferenciais.map((i) => i.charAt(0).toLocaleLowerCase("pt-BR") + i.slice(1)))}.`
    : "";
  const descricao = `${nome} fica ${local}. ${opcao}. ${lazer}`
    .replace(/\s+/g, " ")
    .trim();
  return {
    nome,
    regiao,
    fase,
    quartos,
    area,
    opcao,
    planta: limpar(planta?.rotulo),
    chamada,
    descricao,
    lazer,
    diferenciais,
  };
}
export type Resumo = ReturnType<typeof resumo>;
export type Marca = { nome: string; creci: string; whatsappExibicao: string };
export function material(
  d: Cadastro,
  r: Resumo,
  marca: Marca,
  modelo: Modelo,
  origem: "instagram" | "facebook",
) {
  const slug = d.slug?.current;
  const url =
    slug && /^[a-zA-Z0-9_-]+$/.test(slug)
      ? `https://claudioimoveis.com/imovel/${slug}?utm_source=${origem}&utm_medium=paid_social`
      : "";
  const titulo = {
    Apresentação: `${r.nome} em ${r.regiao}`,
    Planta: `${r.quartos} em ${r.regiao}`,
    Visita: `Conheça o ${r.nome}`,
  }[modelo];
  const abertura = {
    Apresentação: `Conheça o ${r.nome}, em ${r.regiao}. ${r.opcao}. ${r.lazer}`,
    Planta: `Como você distribuiria os móveis? No ${r.nome}, em ${r.regiao}, há uma opção de ${r.quartos.toLowerCase()}${r.area ? ` com ${r.area}` : ""}. Peça a planta para conferir as medidas.`,
    Visita: `Quer conhecer o ${r.nome} em ${r.regiao}? Conte ao Cláudio qual dia funciona para você e confirme a disponibilidade da unidade.`,
  }[modelo];
  const cta = {
    Apresentação: "Peça fotos e condições pelo WhatsApp.",
    Planta: "Fale com o Cláudio pelo WhatsApp.",
    Visita: "Consulte a agenda pelo WhatsApp.",
  }[modelo];
  const legenda = [
    abertura.trim(),
    `${cta} ${marca.whatsappExibicao}`,
    `${marca.nome} | ${marca.creci}`,
    "Imagens ilustrativas. Consulte condições e disponibilidade.",
    limpar(d.textoLegal),
  ]
    .filter(Boolean)
    .join("\n\n");
  const briefing = [
    `${marca.nome} | ${r.nome}`,
    `${r.regiao} | ${r.fase} | ${r.planta} | ${r.opcao}`,
    `Peça ${modelo} para ${origem}. Feed 1080 × 1350 e Stories 1080 × 1920.`,
    `Leve o visitante à ficha do imóvel pelo botão Saiba mais. O objetivo é receber pedidos de informações.`,
    `TÍTULO\n${titulo}`,
    legenda,
    `DESTINO\n${url || "Gerar o link e conferir a publicação da ficha."}`,
    "Antes de veicular, confirme autorização das fotos, disponibilidade, dados da planta, registro e texto comercial com o corretor. Teste o link no celular.",
    "Defina verba, período, área de veiculação e responsável antes de ativar a campanha.",
    "Acompanhar custo por contato qualificado e por visita agendada. Registrar cada pessoa uma vez.",
  ].join("\n\n");
  return { url, legenda, titulo, briefing };
}
