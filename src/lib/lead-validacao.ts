import { z } from "zod";
import { isIP } from "node:net";

// Só a plataforma da Vercel controla o cabeçalho próprio dela.
// Nos outros ambientes, o proxy de entrada deve sobrescrever ou anexar o IP real.
export function enderecoCliente(headers: Pick<Headers, "get">, vercel: boolean) {
  const origem = vercel ? headers.get("x-vercel-forwarded-for") : null;
  const ip = (origem ?? headers.get("x-forwarded-for"))?.split(",").at(-1)?.trim();
  if (!ip || !isIP(ip)) return "local";
  if (isIP(ip) === 4) return ip;
  if (ip.includes("%")) return "local";
  return new URL(`http://[${ip}]/`).hostname.slice(1, -1);
}

const esquema = z.object({
  nome: z
    .string()
    .trim()
    .min(2, "Digite seu nome.")
    .max(80, "Use até 80 caracteres.")
    .refine((nome) => !/[\p{Cc}\p{Zl}\p{Zp}]/u.test(nome), "Digite o nome em uma linha."),
  whatsapp: z
    .string()
    .max(32, "Digite um WhatsApp válido com DDD.")
    .transform((valor) => valor.replace(/\D/g, ""))
    .transform((valor) =>
      valor.length === 10 || valor.length === 11 ? `55${valor}` : valor,
    )
    .refine((valor) => /^55\d{10,11}$/.test(valor), "Digite um WhatsApp válido com DDD."),
  email: z
    .string()
    .trim()
    .max(254, "Use até 254 caracteres.")
    .transform((valor) => valor.toLowerCase())
    .refine(
      (valor) => !valor || z.email().safeParse(valor).success,
      "Digite um e-mail válido.",
    ),
  consentimento: z.literal("on", { error: "Autorize o contato para continuar." }),
  marketing: z.enum(["granted-v1", "denied"]).catch("denied"),
  imovelId: z
    .string()
    .trim()
    .max(128)
    .refine((valor) => !valor || /^[a-zA-Z0-9_.-]+$/.test(valor), "Imóvel inválido.")
    .optional(),
  pagina: z.string().trim().max(500),
  utmSource: z.string().trim().max(200).optional(),
  utmMedium: z.string().trim().max(200).optional(),
  utmCampaign: z.string().trim().max(200).optional(),
  utmContent: z.string().trim().max(200).optional(),
  fbclid: z.string().trim().max(500).optional(),
  empresa: z.string().max(0),
  iniciadoEm: z.coerce.number().int().positive(),
});

function campos(formData: FormData) {
  const texto = (nome: string) => formData.get(nome) ?? "";
  return {
    nome: texto("nome"),
    whatsapp: texto("whatsapp"),
    email: texto("email"),
    consentimento: texto("consentimento"),
    marketing: texto("marketing"),
    imovelId: texto("imovelId") || undefined,
    pagina: texto("pagina"),
    utmSource: texto("utmSource") || undefined,
    utmMedium: texto("utmMedium") || undefined,
    utmCampaign: texto("utmCampaign") || undefined,
    utmContent: texto("utmContent") || undefined,
    fbclid: texto("fbclid") || undefined,
    empresa: texto("empresa"),
    iniciadoEm: texto("iniciadoEm"),
  };
}

export function validarLead(formData: FormData) {
  return esquema.safeParse(campos(formData));
}
