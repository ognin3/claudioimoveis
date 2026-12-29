export type DadosAvisoLead = {
  nome: string;
  whatsapp: string;
  imovel?: string;
  pagina: string;
  linkWhatsapp: string;
};

export type CorpoAvisoLead = {
  nome: string;
  whatsapp: string;
  imovel?: string;
  pagina: string;
  linkWhatsapp: string;
};

/** Monta apenas os dados necessários para o bot avisar o corretor. */
export function montarCorpoAvisoLead(dados: DadosAvisoLead): CorpoAvisoLead {
  return {
    nome: dados.nome,
    whatsapp: dados.whatsapp.replace(/\D/g, ""),
    ...(dados.imovel ? { imovel: dados.imovel } : {}),
    pagina: dados.pagina,
    linkWhatsapp: dados.linkWhatsapp,
  };
}

/**
 * Envia o aviso ao webhook configurado no servidor. Sem a variável, não faz
 * nada. A URL é secreta e nunca aparece em erros ou mensagens.
 */
export async function enviarAvisoLead(dados: DadosAvisoLead): Promise<void> {
  const endereco = process.env.LEAD_AVISO_WEBHOOK_URL?.trim();
  if (!endereco) return;

  try {
    const url = new URL(endereco);
    if (url.protocol !== "https:") throw new Error();
  } catch {
    throw new Error("Configuração do aviso ao bot inválida.");
  }

  let resposta: Response;
  try {
    resposta = await fetch(endereco, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(montarCorpoAvisoLead(dados)),
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });
  } catch {
    throw new Error("Falha ao enviar o aviso ao bot.");
  }

  if (!resposta.ok) {
    throw new Error(`Aviso ao bot respondeu com status ${resposta.status}.`);
  }
}
