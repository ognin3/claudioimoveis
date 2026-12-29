"use client";

import Link from "next/link";
import { useActionState, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, LoaderCircle } from "lucide-react";
import { cadastrarLead, type EstadoLead } from "@/app/(site)/actions/lead";
import { InputField } from "@/components/ui/Input";
import { buttonClasses } from "@/components/ui/Button";
import { dispararLeadMeta } from "@/lib/meta/pixel";
import { medirEvento } from "@/lib/google/analytics";
import { cn } from "@/lib/utils";
import { CHAVE_ATRIBUICAO, EVENTO_MARKETING, escolherMarketing, marketingAutorizado } from "@/lib/meta/consent";
import { limparAtribuicao, limparPagina } from "@/lib/meta/attribution";

const estadoInicial: EstadoLead = {};

type LeadFormProps = {
  imovel?: { id: string; slug: string; nome: string; bairro: string };
  /** Onde o formulário está, para a medição. */
  origem: string;
  compacto?: boolean;
  className?: string;
};

export function LeadForm({ imovel, origem, compacto = false, className }: LeadFormProps) {
  const [estado, action, pending] = useActionState(cadastrarLead, estadoInicial);
  const [telefone, setTelefone] = useState("");
  const [marketing, setMarketing] = useState(false);
  const router = useRouter();
  const empresaId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const iniciadoEmRef = useRef<HTMLInputElement>(null);
  const redirecionou = useRef(false);

  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    if (iniciadoEmRef.current) iniciadoEmRef.current.value = String(Date.now());
    const atualizar = () => setMarketing(marketingAutorizado());
    atualizar();
    window.addEventListener(EVENTO_MARKETING, atualizar);
    window.addEventListener("storage", atualizar);
    return () => {
      window.removeEventListener(EVENTO_MARKETING, atualizar);
      window.removeEventListener("storage", atualizar);
    };
  }, []);

  useEffect(() => {
    if (!estado.sucesso || !estado.eventId || redirecionou.current)
      return;
    redirecionou.current = true;
    if (estado.marketingAutorizado) dispararLeadMeta(estado.eventId, imovel?.nome);
    medirEvento("generate_lead", { origem, imovel: imovel?.slug });
    router.push("/obrigado");
  }, [estado, imovel?.nome, imovel?.slug, origem, router]);

  return (
    <form
      ref={formRef}
      action={action}
      onSubmit={() => {
        const form = formRef.current;
        if (!form) return;
        const autorizado = marketingAutorizado();
        let salvo: Record<string, unknown> = {};
        if (autorizado) {
          try { salvo = JSON.parse(sessionStorage.getItem(CHAVE_ATRIBUICAO) ?? "{}"); }
          catch { /* Atribuição inválida é descartada. */ }
        }
        const params = new URLSearchParams(location.search);
        const campanhaAtual = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"].some((chave) => params.has(chave));
        const atribuicao = autorizado ? limparAtribuicao(campanhaAtual ? {
          utmSource: params.get("utm_source"), utmMedium: params.get("utm_medium"),
          utmCampaign: params.get("utm_campaign"), utmContent: params.get("utm_content"), fbclid: params.get("fbclid"),
        } : salvo) : {};
        for (const nome of ["utmSource", "utmMedium", "utmCampaign", "utmContent", "fbclid"]) {
          const input = form.elements.namedItem(nome) as HTMLInputElement;
          input.value = atribuicao[nome as keyof typeof atribuicao] ?? "";
        }
        (form.elements.namedItem("marketing") as HTMLInputElement).value = autorizado ? "granted-v2" : "denied";
        (form.elements.namedItem("pagina") as HTMLInputElement).value = limparPagina(location.href, location.origin);
      }}
      className={cn(
        "border-noite-800 bg-noite-900 rounded-[length:var(--radius-card)] border",
        compacto ? "p-5" : "p-6 sm:p-8",
        className,
      )}
      noValidate
    >
      <div className={compacto ? "pr-6" : "max-w-xl"}>
        <p className="font-display text-noite-50 text-2xl leading-tight font-medium">
          {imovel
            ? imovel.nome
            : "Solicite uma simulação"}
        </p>
        <p className="text-noite-400 mt-2 text-sm leading-relaxed">
          O Cláudio confere disponibilidade, entrada e subsídio e responde pelo WhatsApp.
        </p>
      </div>

      <div className={cn("mt-5 grid gap-4", !compacto && "sm:grid-cols-2")}>
        <InputField
          label="Seu nome"
          name="nome"
          maxLength={80}
          autoComplete="name"
          required
          erro={estado.erros?.nome}
        />
        <InputField
          label="WhatsApp com DDD"
          name="whatsapp"
          maxLength={32}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="(21) 99999-9999"
          value={telefone}
          onChange={(e) => setTelefone(formatarTelefone(e.target.value))}
          required
          erro={estado.erros?.whatsapp}
        />
        <InputField
          label="E-mail (opcional)"
          name="email"
          maxLength={254}
          type="email"
          autoComplete="email"
          containerClassName={!compacto ? "sm:col-span-2" : undefined}
          erro={estado.erros?.email}
        />
      </div>

      {/* Honeypot: fora da tela, mas nao type=hidden para bots preencherem. */}
      <div className="absolute -left-[10000px]" aria-hidden>
        <label htmlFor={empresaId}>Empresa</label>
        <input id={empresaId} name="empresa" tabIndex={-1} autoComplete="off" />
      </div>

      <input ref={iniciadoEmRef} type="hidden" name="iniciadoEm" />
      <input type="hidden" name="pagina" />
      <input type="hidden" name="marketing" />
      <input type="hidden" name="utmSource" />
      <input type="hidden" name="utmMedium" />
      <input type="hidden" name="utmCampaign" />
      <input type="hidden" name="utmContent" />
      <input type="hidden" name="fbclid" />
      {imovel && <input type="hidden" name="imovelId" value={imovel.id} />}

      <label className="text-noite-400 mt-5 flex cursor-pointer items-start gap-3 font-sans text-xs leading-relaxed">
        <input
          type="checkbox"
          name="consentimento"
          required
          className="accent-ouro-400 mt-0.5 size-4 shrink-0"
        />
        <span>
          Autorizo o contato do corretor sobre imóveis e financiamento. Consulte a{" "}
          <Link
            href="/privacidade"
            className="text-ouro-400 underline underline-offset-2"
          >
            política de privacidade
          </Link>
          .
        </span>
      </label>
      {estado.erros?.consentimento && (
        <p className="text-ouro-300 mt-1 font-sans text-sm" aria-live="polite">
          {estado.erros.consentimento}
        </p>
      )}
      <label className="text-noite-300 mt-4 flex min-h-11 cursor-pointer items-start gap-3 text-xs leading-relaxed">
        <input type="checkbox" checked={marketing} onChange={(e) => escolherMarketing(e.target.checked)} className="accent-ouro-400 mt-0.5 size-4 shrink-0" />
        <span>Opcional: autorizo cookies, o envio à Meta de identificadores de contato e navegação para medir anúncios e o uso do Google Analytics para medir visitas e cliques, sem meus dados de contato. Recusar não impede o contato. Posso alterar a escolha nas preferências de privacidade.</span>
      </label>

      {estado.mensagem && (
        <p className="text-ouro-300 mt-4 font-sans text-sm" role="alert">
          {estado.mensagem}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className={buttonClasses("primary", "lg", "mt-5 w-full px-3 text-sm")}
      >
        {pending ? (
          <>
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
            Enviando…
          </>
        ) : (
          <>
            Receber condições
            <ArrowRight className="size-4" aria-hidden />
          </>
        )}
      </button>

      <p className="text-noite-500 mt-3 flex items-center justify-center gap-1.5 text-center font-sans text-xs">
        <CheckCircle2 className="text-ouro-400 size-3.5" aria-hidden />
        Seus dados são protegidos.
      </p>
    </form>
  );
}

function formatarTelefone(valor: string) {
  const digitos = valor.replace(/\D/g, "").slice(0, 11);
  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 6) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
  if (digitos.length <= 10) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
  }
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}
