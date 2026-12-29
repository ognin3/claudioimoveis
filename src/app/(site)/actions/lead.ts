"use server";

import { headers, cookies } from "next/headers";
import { createHmac, randomUUID } from "node:crypto";
import { after } from "next/server";
import { validarLead, enderecoCliente } from "@/lib/lead-validacao";
import { clienteEscrita } from "@/lib/sanity/client";
import { queryControlesTaxaExpirados, queryImovelParaLead } from "@/lib/sanity/queries";
import { enviarLeadMeta } from "@/lib/meta/capi";
import { enviarAvisoLead } from "@/lib/lead-aviso";
import { linkWhatsAppCliente } from "@/lib/whatsapp";
import { site } from "@/lib/site";
import { limparAtribuicao, limparPagina } from "@/lib/meta/attribution";
import {
  createLeadReceipt,
  LEAD_RECEIPT_COOKIE,
  LEAD_RECEIPT_MAX_AGE,
} from "@/lib/lead-receipt";

export type EstadoLead = {
  sucesso?: boolean;
  mensagem?: string;
  erros?: Partial<Record<"nome" | "whatsapp" | "email" | "consentimento", string>>;
  eventId?: string;
  marketingAutorizado?: boolean;
};

const tentativasLocais = new Map<string, number[]>();
function excedeuLimiteLocal(chave: string) {
  const agora = Date.now();
  const janela = 10 * 60 * 1000;
  const recentes = (tentativasLocais.get(chave) ?? []).filter((t) => agora - t < janela);
  if (recentes.length >= 5) return true;
  if (tentativasLocais.size >= 1000) {
    for (const [id, tempos] of tentativasLocais) {
      if (agora - tempos[tempos.length - 1] >= janela) tentativasLocais.delete(id);
    }
    if (tentativasLocais.size >= 1000 && !tentativasLocais.has(chave)) return true;
  }
  recentes.push(agora);
  tentativasLocais.set(chave, recentes);
  return false;
}

async function excedeuLimitePersistente(
  cliente: ReturnType<typeof clienteEscrita>,
  ip: string,
) {
  if (process.env.NODE_ENV !== "production") return excedeuLimiteLocal(ip);

  const segredo =
    process.env.LEAD_SECURITY_SECRET ?? process.env.SANITY_REVALIDATE_SECRET;
  if (!segredo) {
    throw new Error("LEAD_SECURITY_SECRET ausente no ambiente de produção.");
  }

  const duracaoJanela = 10 * 60 * 1000;
  const janela = Math.floor(Date.now() / duracaoJanela);
  const identificador = createHmac("sha256", segredo)
    .update(ip)
    .digest("hex")
    .slice(0, 32);
  const id = `drafts.controleTaxaLead.${janela}.${identificador}`;

  await cliente
    .transaction()
    .createIfNotExists({
      _id: id,
      _type: "controleTaxaLead",
      tentativas: 0,
      expiraEm: new Date((janela + 2) * duracaoJanela).toISOString(),
    })
    .patch(id, (patch) => patch.inc({ tentativas: 1 }))
    .commit({ visibility: "sync" });

  const controle = await cliente.getDocument<{ tentativas?: number }>(id);

  if (
    !controle ||
    !Number.isSafeInteger(controle.tentativas) ||
    (controle.tentativas ?? 6) > 5
  )
    return true;
  // A manutenção de contadores antigos não deve atrasar nem impedir o contato.
  if (controle.tentativas === 1)
    after(async () => {
      try {
        const expirados = await cliente.fetch<string[]>(
          queryControlesTaxaExpirados,
          {
            agora: new Date().toISOString(),
          },
          { perspective: "raw" },
        );
        if (expirados.length > 0) {
          const limpeza = cliente.transaction();
          expirados.forEach((documentoId) => limpeza.delete(documentoId));
          await limpeza.commit({ visibility: "async" });
        }
      } catch {
        console.warn("Falha na limpeza de contadores expirados");
      }
    });
  return false;
}

export async function cadastrarLead(
  _estado: EstadoLead,
  formData: FormData,
): Promise<EstadoLead> {
  if (!(formData instanceof FormData)) return { mensagem: "Formulário inválido." };
  const validado = validarLead(formData);
  if (!validado.success) {
    const erros = validado.error.flatten().fieldErrors;
    return {
      mensagem: "Revise os campos destacados.",
      erros: {
        nome: erros.nome?.[0],
        whatsapp: erros.whatsapp?.[0],
        email: erros.email?.[0],
        consentimento: erros.consentimento?.[0],
      },
    };
  }

  const dados = validado.data;
  const tempoPreenchimento = Date.now() - dados.iniciadoEm;
  if (tempoPreenchimento < 1_000 || tempoPreenchimento > 2 * 60 * 60 * 1_000) {
    return { mensagem: "Atualize a página e tente novamente." };
  }

  const cookieStore = await cookies();
  cookieStore.set(LEAD_RECEIPT_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/obrigado",
    maxAge: 0,
  });
  const cabecalhos = await headers();
  const ip = enderecoCliente(cabecalhos, process.env.VERCEL === "1");
  let cliente: ReturnType<typeof clienteEscrita>;
  try {
    cliente = clienteEscrita();
    if (await excedeuLimitePersistente(cliente, ip)) {
      return {
        mensagem: "Muitas tentativas. Aguarde alguns minutos e tente novamente.",
      };
    }
  } catch {
    console.error("Falha ao aplicar proteção do formulário");
    return { mensagem: "Não foi possível enviar agora. Tente novamente pelo WhatsApp." };
  }

  let imovel: { _id: string; nome: string; bairro?: string } | null = null;
  if (dados.imovelId) {
    try {
      imovel = await cliente.fetch(queryImovelParaLead, { id: dados.imovelId });
    } catch {
      console.error("Falha ao validar imóvel do lead");
      return {
        mensagem: "Não foi possível enviar agora. Tente novamente pelo WhatsApp.",
      };
    }
    if (!imovel) {
      return { mensagem: "Este imóvel não está mais disponível. Escolha outro imóvel." };
    }
  }

  const agora = new Date().toISOString();
  const eventId = randomUUID();
  const pagina = limparPagina(dados.pagina, site.url);
  const marketingAutorizado = dados.marketing === "granted-v2";
  const origem = { pagina, ...(marketingAutorizado ? limparAtribuicao(dados) : {}) };

  try {
    await cliente.create({
      // O dataset é público; drafts só podem ser lidos por clientes autenticados.
      _id: `drafts.lead.${eventId}`,
      _type: "lead",
      nome: dados.nome,
      whatsapp: dados.whatsapp,
      ...(dados.email ? { email: dados.email } : {}),
      ...(imovel ? { imovel: { _type: "reference", _ref: imovel._id } } : {}),
      status: "novo",
      criadoEm: agora,
      consentidoEm: agora,
      marketing: { autorizado: marketingAutorizado, versao: "v2", registradoEm: agora },
      eventId,
      origem,
    });
  } catch {
    console.error("Falha ao gravar lead no Sanity");
    return { mensagem: "Não foi possível enviar agora. Tente novamente pelo WhatsApp." };
  }
  cookieStore.set(LEAD_RECEIPT_COOKIE, createLeadReceipt(imovel ?? undefined), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/obrigado",
    maxAge: LEAD_RECEIPT_MAX_AGE,
  });

  const mensagensFalha = {
    email: "Falha na notificação por e-mail",
    aviso: "Falha no aviso ao bot",
    marketing: "Falha no evento de marketing",
  } as const;
  const tarefas: Array<{
    nome: keyof typeof mensagensFalha;
    promessa: Promise<void>;
  }> = [
    {
      nome: "email",
      promessa: notificarLead({
        nome: dados.nome,
        whatsapp: dados.whatsapp,
        email: dados.email || undefined,
        imovel: imovel?.nome,
        pagina,
      }),
    },
    {
      nome: "aviso",
      promessa: enviarAvisoLead({
        nome: dados.nome,
        whatsapp: dados.whatsapp,
        imovel: imovel?.nome,
        pagina,
        linkWhatsapp: linkWhatsAppCliente(dados.whatsapp),
      }),
    },
  ];
  if (marketingAutorizado) {
    tarefas.push({
      nome: "marketing",
      promessa: enviarLeadMeta({
        marketingAutorizado: true,
        eventId,
        url: pagina,
        telefone: dados.whatsapp,
        email: dados.email || undefined,
        ip: ip === "local" ? undefined : ip,
        userAgent: cabecalhos.get("user-agent")?.slice(0, 512),
        fbp: cookieStore.get("_fbp")?.value,
        fbc: cookieStore.get("_fbc")?.value,
        imovel: imovel?.nome,
      }),
    });
  }
  const resultados = await Promise.allSettled(tarefas.map((tarefa) => tarefa.promessa));
  resultados.forEach((resultado, indice) => {
    if (resultado.status === "rejected")
      console.error(mensagensFalha[tarefas[indice].nome]);
  });

  return {
    sucesso: true,
    eventId,
    marketingAutorizado,
  };
}

async function notificarLead(lead: {
  nome: string;
  whatsapp: string;
  email?: string;
  imovel?: string;
  pagina: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const para = process.env.LEAD_NOTIFICACAO_EMAIL;
  const de = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !para || !de) return;

  const resposta = await fetch("https://api.resend.com/emails", {
    method: "POST",
    redirect: "error",
    headers: { Authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: de,
      to: [para],
      subject: `Novo lead: ${lead.nome}${lead.imovel ? ` · ${lead.imovel}` : ""}`,
      text: [
        `Nome: ${lead.nome}`,
        `WhatsApp: ${lead.whatsapp}`,
        lead.email ? `E-mail: ${lead.email}` : "",
        lead.imovel ? `Imóvel: ${lead.imovel}` : "",
        `Origem: ${lead.pagina}`,
      ]
        .filter(Boolean)
        .join("\n"),
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });
  if (!resposta.ok) throw new Error(`Resend ${resposta.status}`);
}
