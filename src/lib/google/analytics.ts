"use client";

import { apagarCookies, marketingAutorizado } from "../meta/consent.ts";
import { limparPagina } from "../meta/attribution.ts";

/** ID público da propriedade GA4. Não é segredo. */
export const ID_GA = "G-Y7Y0TQK76W";
const CHAVE_DESLIGA = `ga-disable-${ID_GA}` as const;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    [CHAVE_DESLIGA]?: boolean;
  }
}

/**
 * Módulos do contêiner que leem a URL real, links ou campos por conta própria,
 * sem respeitar a página limpa. Ficam bloqueados mesmo se ligados no painel.
 */
const MODULOS_BLOQUEADOS = [
  "ccd_em_site_search",
  "ccd_em_page_view",
  "ccd_em_form",
  "ccd_em_outbound_click",
  "ccd_em_download",
  "ccd_em_scroll",
  "ccd_em_video",
  "ogt_1p_data_v2",
  "ogt_auto_events",
];

const OPCOES = {
  send_page_view: false,
  allow_google_signals: false,
  allow_ad_personalization_signals: false,
};

let ultimaPagina: string | null = null;

/** De outro site fica só a origem; do próprio site, só o caminho. */
export function limparReferencia(valor: string, base: string): string {
  if (!valor) return "";
  try {
    const url = new URL(valor);
    if (!/^https?:$/.test(url.protocol)) return "";
    return url.origin === new URL(base).origin
      ? limparPagina(valor, base)
      : url.origin + "/";
  } catch {
    return "";
  }
}

function carregar(contexto: Record<string, string>) {
  window[CHAVE_DESLIGA] = false;
  if (window.gtag) return;
  const fila: unknown[] = (window.dataLayer = window.dataLayer ?? []);
  fila.push({ "gtm.blocklist": MODULOS_BLOQUEADOS });
  // O gtag.js só reconhece o objeto `arguments`, não um array.
  window.gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    fila.push(arguments);
  };
  window.gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  // Antes do `js`: ele já configura o contêiner e enviaria a URL real sozinho.
  window.gtag("set", { ...contexto, ...OPCOES });
  window.gtag("js", new Date());
  window.gtag("config", ID_GA, { ...contexto, ...OPCOES });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${ID_GA}`;
  document.head.appendChild(script);
}

/** Envia um page_view por mudança de página, sempre com a URL limpa. */
export function medirPagina() {
  if (!marketingAutorizado()) return;
  const pagina = limparPagina(location.href, location.origin);
  if (pagina === ultimaPagina) return;
  const contexto = {
    page_location: pagina,
    page_referrer: ultimaPagina ?? limparReferencia(document.referrer, location.origin),
  };
  ultimaPagina = pagina;
  carregar(contexto);
  // `set` vale também para os eventos que o próprio gtag.js cria.
  window.gtag?.("set", contexto);
  window.gtag?.("event", "page_view", contexto);
}

/** Só slug do imóvel e origem do botão: nunca dado de contato ou texto digitado. */
export function medirEvento(
  nome: "clique_whatsapp" | "generate_lead",
  { origem, imovel }: { origem: string; imovel?: string },
) {
  if (!marketingAutorizado()) return;
  medirPagina();
  window.gtag?.("event", nome, { origem, ...(imovel ? { imovel } : {}) });
}

/** O script já carregado não sai da página; a chave oficial impede novos envios. */
export function pararAnalytics() {
  window[CHAVE_DESLIGA] = true;
  ultimaPagina = null;
  apagarCookies((nome) => nome === "_ga" || nome.startsWith("_ga_"));
}
