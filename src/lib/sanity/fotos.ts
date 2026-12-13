/**
 * Apenas fotografias de imóveis. A URL do asset original contém as dimensões,
 * inclusive quando o catálogo não envia os metadados do Sanity.
 * https://www.sanity.io/docs/apis-and-sdks/image-urls
 */
function dimensoes(url: URL) {
  const rect = url.searchParams.get("rect")?.split(",").map(Number);
  if (rect && rect.length === 4 && rect[2] > 0 && rect[3] > 0) {
    return { largura: rect[2], altura: rect[3] };
  }
  const partes = url.pathname.match(/-(\d+)x(\d+)\.[a-z0-9]+$/i);
  return partes ? { largura: Number(partes[1]), altura: Number(partes[2]) } : null;
}

// Recorta no CDN só o que object-fit: cover já esconderia. Os parâmetros
// horizontal/vertical correspondem ao object-position aplicado pelo CSS.
function enquadrar(url: URL, aspecto: number, horizontal = 0.5, vertical = 0.5) {
  const original = dimensoes(url);
  if (!original || url.searchParams.has("rect")) return;
  const { largura, altura } = original;
  const w = Math.min(largura, Math.round(altura * aspecto));
  const h = Math.min(altura, Math.round(largura / aspecto));
  if (w === largura && h === altura) return;
  const x = Math.round((largura - w) * horizontal);
  const y = Math.round((altura - h) * vertical);
  url.searchParams.set("rect", [x, y, w, h].join(","));
}

type Uso = "cartao" | "vitrine" | "celular" | "galeria" | "miniatura";

/** O loader de next/image ainda escolhe largura, compressão e formato. */
export function fotoImovel(src: string, uso: Uso) {
  const url = new URL(src);
  const pequena = uso === "cartao" || uso === "miniatura";
  if (uso === "cartao") enquadrar(url, 1.64);
  if (uso === "celular") enquadrar(url, 0.9, 0.68);
  url.searchParams.set("sharp", pequena ? "18" : "17");
  url.searchParams.set("fit", pequena ? "max" : "clip");
  return url.toString();
}

/** Só solicitar após gesto de zoom. Preserva o enquadramento da galeria. */
export function fotoZoom(src: string) {
  const url = new URL(src);
  const original = dimensoes(url);
  if (!original) return src;
  const maiorLado = Math.max(original.largura, original.altura);
  const escala = Math.min(2, 3840 / maiorLado);
  url.searchParams.set("w", String(Math.round(original.largura * escala)));
  url.searchParams.set("fit", "clip");
  url.searchParams.set("sharp", "18");
  url.searchParams.set("q", "82");
  url.searchParams.set("auto", "format");
  return url.toString();
}
