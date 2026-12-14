import { revalidateTag } from "next/cache";
import { parseBody } from "next-sanity/webhook";
import { NextResponse, NextRequest } from "next/server";
import { tagsParaDocumento } from "@/lib/sanity/tags";
import { documentoWebhook, limitarFluxo, limiteWebhook } from "@/lib/sanity/webhook";

function falha(status: number) {
  return NextResponse.json(
    { erro: "Não foi possível processar a atualização." },
    { status },
  );
}

export async function POST(requisicao: NextRequest) {
  const segredo = process.env.SANITY_REVALIDATE_SECRET?.trim();
  if (!segredo) return falha(503);
  if (!requisicao.headers.get("sanity-webhook-signature")) return falha(401);
  if (!requisicao.body) return falha(400);
  if (Number(requisicao.headers.get("content-length")) > limiteWebhook) return falha(413);

  let dados: unknown;
  try {
    // A assinatura precisa dos bytes originais, sem reserializar o JSON.
    const entrada = new NextRequest(requisicao.url, {
      method: "POST",
      headers: requisicao.headers,
      body: requisicao.body.pipeThrough(limitarFluxo(limiteWebhook)),
    });
    const resultado = await parseBody<unknown>(entrada, segredo);
    if (resultado.isValidSignature !== true) return falha(401);
    dados = resultado.body;
  } catch (erro) {
    return falha(erro instanceof RangeError ? 413 : 400);
  }

  const corpo = documentoWebhook.safeParse(dados);
  if (!corpo.success) return falha(400);
  const tags = tagsParaDocumento(corpo.data._type, corpo.data.slug?.current ?? undefined);
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
  return NextResponse.json({ revalidado: tags.length > 0 });
}
