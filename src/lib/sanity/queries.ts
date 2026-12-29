import { defineQuery } from "next-sanity";

/**
 * Todas as queries GROQ do site moram aqui — nunca inline em componente.
 *
 * PROJECAO DO CARD (`camposCard`) e deliberadamente enxuta: o catalogo manda a
 * lista inteira para o cliente e filtra sem request nenhum. Cada campo a mais
 * aqui pesa no payload de TODOS os imoveis. Ver docs/PLANO-DE-ACAO.md Fase 5.
 */

const camposImagem = /* groq */ `{
  "url": asset->url,
  "lqip": asset->metadata.lqip,
  "aspecto": asset->metadata.dimensions.aspectRatio,
  alt
}`;

/** Só o necessário para desenhar um card e aplicar os filtros. */
const camposComuns = /* groq */ `
  "id": _id,
  "slug": slug.current,
  nome,
  chamada,
  status,
  destaque,
  ordem,
  "construtora": construtora->{ "slug": slug.current, nome },
  "regiao": regiao->{ "slug": slug.current, nome, zona },
  "quartos": array::unique(tipologias[].quartos),
  "areaMin": math::min(tipologias[].areaPrivativa),
  "areaMax": math::max(tipologias[].areaPrivativa),
  "vagasMax": math::max(tipologias[].vagas),
  "totalFotos": count(galeria)
`;

// Banners de 1440 × 500 perdem quase metade da largura nos cartões.
// Prefira uma foto horizontal completa e preserve a capa no detalhe do imóvel.
// Vistas de lazer do Pixinguinha Rosa, Piedade, Origem e Nova Irajá.
// A seleção por referência só vale enquanto a foto pertencer à galeria.
// Uma nova capa de proporção convencional sempre tem preferência.
const camposCard = /* groq */ `
  ${camposComuns},
  "capa": select(
    capa.asset->metadata.dimensions.aspectRatio > 2.1 => coalesce(
      galeria[asset._ref in [
        "image-fe0489ce54c0f9ba0b7c5f07c0afa4e6e866e31d-1440x900-webp",
        "image-6c51b096c87d9ec09de43f6b5f8b2e68054c63c8-1440x900-webp",
        "image-e144c04547ec3b8e333d7350ed86cec0cbf74036-1440x900-webp",
        "image-796fb1fcb9fc5be16fd1fdab3965b121bc6e0637-1440x900-webp"
      ]][0],
      galeria[defined(asset._ref)][0], capa
    ), capa
  ) ${camposImagem}
`;

const ordemPadrao = /* groq */ `order(ordem asc, nome asc)`;

/** Catálogo completo. Base do filtro client-side. */
export const queryImoveis = defineQuery(/* groq */ `
  *[_type == "imovel" && publicado == true] | ${ordemPadrao} { ${camposCard} }
`);

// Só o catálogo precisa das URLs das prévias. As fotos são baixadas no clique.
export const queryCatalogo = defineQuery(/* groq */ `
  *[_type == "imovel" && publicado == true] | ${ordemPadrao} {
    ${camposCard},
    "amostras": galeria[defined(asset._ref)][0...3] {
      "url": asset->url, "aspecto": asset->metadata.dimensions.aspectRatio
    }
  }
`);

/** Seis lançamentos mais recentes da home, sem depender de marcação manual. */
export const queryImoveisDestaque = defineQuery(/* groq */ `
  *[_type == "imovel" && publicado == true && status == "lancamento"]
  | order(_createdAt desc, ordem asc, nome asc) [0...6] {
    ${camposCard}
  }
`);

/** Página do imóvel — aqui sim vale trazer tudo. */
export const queryImovel = defineQuery(/* groq */ `
  *[_type == "imovel" && publicado == true && slug.current == $slug][0] {
    ${camposComuns},
    "capa": capa ${camposImagem},
    "locais": locais[] { tipo, endereco, waze, googleMaps },
    coordenadas,
    "textoRegiao": regiao->descricao,
    descricao,
    diferenciais,
    textoLegal,
    video,
    fichaTecnica,
    "galeria": galeria[] ${camposImagem},
    "plantas": plantas[] { ${camposImagem.slice(1, -1)}, rotulo },
    "tipologias": tipologias[] {
      rotulo, quartos, areaPrivativa, suites, vagas,
      "planta": planta ${camposImagem}
    },
    seo {
      titulo,
      descricao,
      "imagem": imagem ${camposImagem}
    },
    "relacionados": *[
      _type == "imovel" && publicado == true && slug.current != $slug
      && regiao._ref == ^.regiao._ref
    ] | ${ordemPadrao} [0...3] { ${camposCard} }
  }
`);

/** Slugs para generateStaticParams. */
export const querySlugsImoveis = defineQuery(/* groq */ `
  *[_type == "imovel" && publicado == true].slug.current
`);

/** Datas editoriais reais, sem carregar o catálogo no sitemap. */
export const queryDocumentosSitemap = defineQuery(/* groq */ `{
  "imoveis": *[_type == "imovel" && publicado == true] {
    "slug": slug.current,
    _updatedAt,
    "capa": capa.asset->url
  },
  "regioes": *[_type == "regiao" && count(*[_type == "imovel" && publicado == true && regiao._ref == ^._id]) > 0] {
    "slug": slug.current,
    _updatedAt
  }
}`);

/** Regiões que têm ao menos um imóvel publicado — alimenta o filtro e as rotas por região. */
export const queryRegioes = defineQuery(/* groq */ `
  *[_type == "regiao" && count(*[_type == "imovel" && publicado == true && regiao._ref == ^._id]) > 0]
  | order(zona asc, nome asc) {
    "slug": slug.current,
    nome,
    zona,
    "total": count(*[_type == "imovel" && publicado == true && regiao._ref == ^._id])
  }
`);

export const queryRegiao = defineQuery(/* groq */ `
  *[_type == "regiao" && slug.current == $slug && count(*[_type == "imovel" && publicado == true && regiao._ref == ^._id]) > 0][0] {
    "slug": slug.current,
    nome,
    zona,
    descricao,
    "imagem": imagem ${camposImagem},
    "imoveis": *[_type == "imovel" && publicado == true && regiao._ref == ^._id]
      | ${ordemPadrao} { ${camposCard} }
  }
`);

export const queryConstrutoras = defineQuery(/* groq */ `
  *[_type == "construtora" && count(*[_type == "imovel" && publicado == true && construtora._ref == ^._id]) > 0]
  | order(nome asc) {
    "slug": slug.current,
    nome,
    "logo": logo ${camposImagem}
  }
`);

export const queryDepoimentos = defineQuery(/* groq */ `
  *[_type == "depoimento" && aprovado == true] | order(_createdAt desc) [0...8] {
    "id": _id,
    nome,
    texto,
    "foto": foto ${camposImagem},
    "imovel": imovel->{ nome, "slug": slug.current }
  }
`);

export const queryConfiguracoes = defineQuery(/* groq */ `
  *[_id == "configuracoes" && _type == "configuracoes"][0] {
    heroTitulo,
    heroSubtitulo,
    sobreTexto,
    "fotoCorretor": fotoCorretor ${camposImagem}
  }
`);

/** Validação server-side do imóvel informado no formulário de lead. */
export const queryImovelParaLead = defineQuery(/* groq */ `
  *[_type == "imovel" && _id == $id && publicado == true][0] {
    _id,
    nome,
    "bairro": regiao->nome
  }
`);

/** Documentos técnicos temporários do limitador, nunca expostos pelo site. */
export const queryControlesTaxaExpirados = defineQuery(/* groq */ `
  *[_type == "controleTaxaLead" && _id in path("drafts.controleTaxaLead.**") && expiraEm < $agora][0...20]._id
`);
