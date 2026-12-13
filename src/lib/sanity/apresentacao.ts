// Recortes em pixels do arquivo original. Uma foto substituída no Studio
// ganha outro identificador e não herda o enquadramento da foto anterior.
const recortes = new Map<string, [number, number, number, number]>([
  // Cantos coloridos do Conceito Califórnia e margens laterais incorporadas.
  ["0f64d71ca1c4e61b1e4ea894622f095dc1a1bc52-1920x1080.jpg", [144, 81, 1632, 918]],
  ["15ee3f8662aecb4bc67677874f00f4ad86984c8e-1920x1080.jpg", [144, 81, 1632, 918]],
  ["838ebf33e6b34bb3969fd67502168633bd1d8af5-1920x1080.jpg", [144, 81, 1632, 918]],
  ["b13cac2dcc448a80af1a810a5e50eee09f2473bb-1920x1080.jpg", [144, 81, 1632, 918]],
  ["6388016400c81c7dfcc386dfee57994dc1c20dc9-1920x1080.jpg", [144, 81, 1632, 918]],
  ["b0975bf47dfb7c34706160beffe3678bceb0b6fd-1920x1080.jpg", [144, 81, 1632, 918]],
  ["5cd6d5d875fb443919aeeab895489560b20b6181-1920x1080.jpg", [144, 81, 1632, 918]],
  ["677ec11279611c4e95370222410dddff883084bb-1920x1080.jpg", [237, 0, 1446, 1080]],
  ["f0607175a2999c5542c75d1aeb0fb1ce306debb2-1920x1080.jpg", [144, 81, 1632, 918]],
  ["94043e3b5061858c70c3d75c9179047ae69529a2-1920x1080.jpg", [144, 81, 1632, 918]],
  ["03aef1699a998fa96a1141c42310eb8ad44bcb18-1920x1080.jpg", [390, 0, 1140, 1080]],
  ["021fc865aa71ded64054ba7f3eae50878053b4dc-1440x900.webp", [272, 0, 896, 900]],
  ["796fb1fcb9fc5be16fd1fdab3965b121bc6e0637-1440x900.webp", [48, 0, 1344, 900]],
  ["2dcccff4c033a3a0b481cdff15a873593a587b22-1440x900.webp", [48, 0, 1344, 900]],
  ["07e060a64844143f831ed32b50f1fbdc24e02b2e-1440x900.webp", [32, 0, 1376, 900]],
  ["79f5d52f8ca855f9d66b3f713a6d7b7e86a297c4-1440x900.webp", [47, 0, 1346, 900]],
  ["13a18c63a78369dd91725c5229e891082712d585-1440x900.webp", [273, 0, 894, 900]],
  ["317db7931664fb9b7ac888e6bb54f4f1920063fb-1440x900.webp", [30, 0, 1380, 900]],
  ["512e570fb39ba4c18606ee848c629626ab5b5867-1440x900.webp", [48, 0, 1344, 900]],
  ["17e5b0510f05c4656a4de38179774a0f0b969ca0-1440x900.webp", [48, 0, 1344, 900]],
  ["56c81a0838c31d503b269f6f781611231ac63118-1440x900.webp", [138, 0, 1164, 900]],
  ["995852398c3637f5fc54b64cad066582144b43d0-1440x900.webp", [385, 0, 670, 900]],
  ["affb0f3bb73099db1d524833dd188a41e40be337-1440x900.webp", [334, 0, 772, 900]],
  ["02ce1bc62f7221f503e46d667271dec7533d9bce-1440x900.webp", [273, 0, 894, 900]],
  ["82611e7f4d08d571f54431df5d0baaf6d483d04e-1440x900.webp", [134, 0, 1172, 900]],
  ["5760a0bd3979133008a1e935ce97d8907b402c77-1440x900.webp", [385, 0, 670, 900]],
  ["9c96b44aac4f0db45b96667a27e09993d8c96cf9-1440x900.webp", [372, 0, 696, 900]],
  ["ceb746716cc38ff8e059d02644bf2ad59f6255c5-1440x900.webp", [362, 0, 716, 900]],
]);

const editoriais = new Set([
  "nome",
  "titulo",
  "descricao",
  "chamada",
  "alt",
  "rotulo",
  "endereco",
  "texto",
  "text",
  "textoLegal",
  "textoRegiao",
  "diferenciais",
  "entrega",
  "heroTitulo",
  "heroSubtitulo",
  "sobreTexto",
]);

// A limpeza é só de apresentação. Preserva slugs, links, identificadores,
// hifens de palavras e números de documentos.
function apresentar(valor: unknown, campo: string): unknown {
  if (typeof valor === "string" && editoriais.has(campo)) {
    return valor
      .replace(/(\d)[\u2013\u2014](?=\d)/g, "$1 a ")
      .replace(/[ \t\u00a0]*[\u2013\u2014][ \t\u00a0]*/g, ", ")
      .replace(/^, |, $/g, "");
  }
  if (Array.isArray(valor)) return valor.map((item) => apresentar(item, campo));
  if (!valor || typeof valor !== "object") return valor;

  const dados = Object.fromEntries(
    Object.entries(valor).map(([chave, item]) => [chave, apresentar(item, chave)]),
  );
  if (typeof dados.url === "string" && "aspecto" in dados) {
    const arquivo = dados.url.substring(dados.url.lastIndexOf("/") + 1);
    const rect = recortes.get(arquivo);
    if (rect) {
      dados.url += `?rect=${rect.join(",")}`;
      dados.aspecto = rect[2] / rect[3];
      dados.lqip = null;
    }
  }
  return dados;
}

export function prepararConteudo<T>(resultado: T): T {
  return apresentar(resultado, "") as T;
}
