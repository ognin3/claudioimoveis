"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CHAVE_ATRIBUICAO, EVENTO_MARKETING, escolherMarketing, lerEscolha, marketingAutorizado, type EscolhaMarketing } from "@/lib/meta/consent";
import { medirEvento, medirPagina, pararAnalytics } from "@/lib/google/analytics";
import { limparAtribuicao, paginaSeguraParaPixel, referenciaSeguraParaPixel } from "@/lib/meta/attribution";
import { buttonClasses } from "@/components/ui/Button";
import "@/lib/meta/pixel";

/** Aviso único de privacidade: controla o Pixel da Meta e o Google Analytics. */
export function MetaPixel() {
  const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID;
  const pathname = usePathname();
  const pesquisa = useSearchParams().toString();
  const [escolha, setEscolha] = useState<EscolhaMarketing | null>(null);
  const ultimaPaginaRastreada = useRef<string | null>(null);

  useEffect(() => {
    const atualizar = () => {
      // Também roda quando a escolha muda em outra aba.
      if (!marketingAutorizado()) pararAnalytics();
      setEscolha(lerEscolha());
    };
    atualizar();
    window.addEventListener(EVENTO_MARKETING, atualizar);
    window.addEventListener("storage", atualizar);
    return () => {
      window.removeEventListener(EVENTO_MARKETING, atualizar);
      window.removeEventListener("storage", atualizar);
    };
  }, []);

  useEffect(() => {
    if (escolha !== "granted") return;
    // Na troca de página o título novo chega um instante depois do caminho.
    const espera = setTimeout(medirPagina, 300);
    return () => clearTimeout(espera);
  }, [pathname, escolha]);

  // Um só ouvinte para todos os botões de WhatsApp, marcados com data-whatsapp.
  useEffect(() => {
    const aoClicar = (evento: MouseEvent) => {
      const link = evento.target instanceof Element ? evento.target.closest<HTMLElement>("a[data-whatsapp]") : null;
      if (link) medirEvento("clique_whatsapp", { origem: link.dataset.whatsapp!, imovel: link.dataset.imovel });
    };
    document.addEventListener("click", aoClicar);
    return () => document.removeEventListener("click", aoClicar);
  }, []);

  useEffect(() => {
    if (escolha === null) return;
    if (!marketingAutorizado()) {
      window.fbq?.("consent", "revoke");
      return;
    }
    const params = new URLSearchParams(pesquisa);
    if (params.has("q")) {
      window.fbq?.("consent", "revoke");
      return;
    }
    if (["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"].some((chave) => params.has(chave))) {
      const atribuicao = limparAtribuicao({
        utmSource: params.get("utm_source"), utmMedium: params.get("utm_medium"),
        utmCampaign: params.get("utm_campaign"), utmContent: params.get("utm_content"), fbclid: params.get("fbclid"),
      });
      try { sessionStorage.setItem(CHAVE_ATRIBUICAO, JSON.stringify(atribuicao)); }
      catch { /* Sem armazenamento, não persistir atribuição. */ }
    }
    // Pixel pode ler a URL inteira: permitir somente rotas e parâmetros aprovados.
    // Referrer também precisa ser seguro antes de carregar o SDK.
    if (!pixelId || !/^\d+$/.test(pixelId) || !referenciaSeguraParaPixel(document.referrer, location.origin) || !paginaSeguraParaPixel(location.href, location.origin)) {
      window.fbq?.("consent", "revoke");
      return;
    }
    if (!window.fbq) {
      const fila: unknown[][] = [];
      const fbq = Object.assign((...args: unknown[]) => {
        if (fbq.callMethod) fbq.callMethod(...args);
        else fila.push(args);
      }, { queue: fila, loaded: true, version: "2.0", callMethod: undefined as ((...args: unknown[]) => void) | undefined });
      window.fbq = fbq;
      window._fbq = fbq;
      fbq("consent", "grant");
      fbq("set", "autoConfig", false, pixelId);
      fbq("init", pixelId);
      const script = document.createElement("script");
      script.async = true;
      script.src = "https://connect.facebook.net/en_US/fbevents.js";
      document.head.appendChild(script);
    } else window.fbq("consent", "grant");
    if (ultimaPaginaRastreada.current !== location.href) {
      window.fbq("track", "PageView");
      ultimaPaginaRastreada.current = location.href;
    }
  }, [pathname, pesquisa, escolha, pixelId]);

  return (
    <aside aria-label="Preferências de privacidade" className="container-site border-noite-700 border-t py-7 pb-24 text-sm text-noite-300 lg:flex lg:justify-between lg:items-center lg:gap-12 lg:pb-8">
      <p>{escolha === null || escolha === "unknown" ? "Opcional: autoriza cookies da Meta, para medir anúncios também com seus dados de contato, e do Google Analytics, para medir visitas e cliques? Você pode pedir contato sem autorizar." : `Medição ${escolha === "granted" ? "autorizada" : "recusada"}. Altere sua escolha a qualquer momento.`} <a href="/privacidade" className="text-ouro-400 underline">Privacidade</a></p>
      <div className="mt-3 flex flex-wrap gap-3 sm:shrink-0 lg:mt-0">
        <button type="button" className={buttonClasses("outline", "sm")} onClick={() => escolherMarketing(true)}>Autorizar medição</button>
        <button type="button" className={buttonClasses("outline", "sm")} onClick={() => escolherMarketing(false)}>Recusar medição</button>
      </div>
    </aside>
  );
}
