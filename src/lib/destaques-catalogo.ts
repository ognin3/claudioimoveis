import type { CardImovel } from "@/types/imovel";

const slugs = [
  "the-pier-residencial",
  "heitor-dos-prazeres-colombina",
  "alto-sao-cristovao",
];

export function destaquesCatalogo(base: CardImovel[]) {
  const selecionados = slugs.flatMap((slug) => base.find((i) => i.slug === slug) ?? []);
  return (selecionados.length ? selecionados : base).slice(0, 3);
}
