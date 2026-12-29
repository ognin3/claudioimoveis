"use client";

import { useEscolhaMarketing } from "@/components/conversao/useEscolhaMarketing";
import { Button } from "@/components/ui/Button";
import { escolherMarketing } from "@/lib/meta/consent";
import { cn } from "@/lib/utils";

const SITUACAO = {
  granted: "Agora: medição autorizada.",
  denied: "Agora: medição recusada.",
  unknown: "Agora: sem escolha, medição desligada.",
};

/** Mesmos botões no pop-up e em /privacidade: recusar custa o mesmo que aceitar. */
export function BotoesMedicao({
  aoEscolher,
  className,
}: {
  aoEscolher?: () => void;
  className?: string;
}) {
  const escolher = (autoriza: boolean) => {
    escolherMarketing(autoriza);
    aoEscolher?.();
  };
  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row", className)}>
      <Button className="h-12 w-full sm:flex-1" onClick={() => escolher(true)}>
        Aceitar
      </Button>
      <Button
        variant="outline"
        className="border-noite-400 text-noite-50 h-12 w-full sm:flex-1"
        onClick={() => escolher(false)}
      >
        Recusar
      </Button>
    </div>
  );
}

export function SituacaoMedicao({ className }: { className?: string }) {
  const escolha = useEscolhaMarketing();
  return (
    <p
      role="status"
      className={cn("text-noite-200 min-h-6 text-sm leading-6", className)}
    >
      {escolha && SITUACAO[escolha]}
    </p>
  );
}

export function OpcoesMedicao() {
  return (
    <div className="border-noite-700 mt-4 max-w-md rounded-[length:var(--radius-card)] border p-5">
      <SituacaoMedicao />
      <BotoesMedicao className="mt-3" />
    </div>
  );
}
