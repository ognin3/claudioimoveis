"use client";

// v2: a autorização passou a incluir o Google Analytics, além da Meta.
const CHAVE_MARKETING = "claudio-marketing-v2";
const CHAVE_ANTIGA = "claudio-marketing-v1";
export const EVENTO_MARKETING = "claudio-marketing-change";
export const CHAVE_ATRIBUICAO = "claudio-attribution-v1";

export type EscolhaMarketing = "granted" | "denied" | "unknown";

/** A recusa antiga continua valendo; a autorização antiga cobria só a Meta. */
export function lerEscolha(): EscolhaMarketing {
  try {
    const atual = localStorage.getItem(CHAVE_MARKETING);
    if (atual === "granted" || atual === "denied") return atual;
    return localStorage.getItem(CHAVE_ANTIGA) === "denied" ? "denied" : "unknown";
  } catch {
    return "denied";
  }
}

export function marketingAutorizado() {
  return lerEscolha() === "granted";
}

/** Apaga em todos os domínios possíveis, pois o cookie pode estar no domínio pai. */
export function apagarCookies(corresponde: (nome: string) => boolean) {
  const nomes = document.cookie.split(";").map((par) => par.split("=")[0].trim());
  const partes = location.hostname.split(".");
  for (const nome of nomes.filter(corresponde)) {
    document.cookie = `${nome}=; Max-Age=0; Path=/; SameSite=Lax`;
    for (let i = 0; i < partes.length - 1; i++) {
      document.cookie = `${nome}=; Max-Age=0; Path=/; Domain=.${partes.slice(i).join(".")}; SameSite=Lax`;
    }
  }
}

export function escolherMarketing(autoriza: boolean) {
  try {
    localStorage.setItem(CHAVE_MARKETING, autoriza ? "granted" : "denied");
    localStorage.removeItem(CHAVE_ANTIGA);
  } catch {
    autoriza = false;
  }
  if (!autoriza) {
    window.fbq?.("consent", "revoke");
    try {
      sessionStorage.removeItem(CHAVE_ATRIBUICAO);
      [
        "utm_source",
        "utm_medium",
        "utm_campaign",
        "utm_content",
        "utm_term",
        "fbclid",
      ].forEach((chave) => sessionStorage.removeItem(chave));
    } catch {
      /* Armazenamento indisponível: nenhuma atribuição será usada. */
    }
    apagarCookies((nome) => nome === "_fbp" || nome === "_fbc");
  }
  window.dispatchEvent(new Event(EVENTO_MARKETING));
}
