"use client";

import * as Dialog from "@radix-ui/react-dialog";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, useSyncExternalStore } from "react";
import { BotoesMedicao, SituacaoMedicao } from "@/components/conversao/OpcoesMedicao";
import { useEscolhaMarketing } from "@/components/conversao/useEscolhaMarketing";
import {
  avisoFoiFechado,
  deveMostrarAviso,
  lembrarAvisoFechado,
  PAGINA_PRIVACIDADE,
} from "@/lib/meta/aviso";

const semAssinatura = () => () => {};
const classeControle =
  "text-noite-400 hover:text-noite-50 inline-flex min-h-11 items-center text-xs underline underline-offset-4 transition-colors";

/**
 * Pergunta sobre a medição ao abrir o site e controle para mudar depois.
 * Não usa o Modal: aqui o celular pede folha embaixo e o X seria uma terceira
 * resposta ambígua. Sem animação de saída, ver CLAUDE.md 5.8.
 */
export function AvisoMedicao() {
  const caminho = usePathname();
  const escolha = useEscolhaMarketing();
  const fechadoAntes = useSyncExternalStore(semAssinatura, avisoFoiFechado, () => true);
  const [fechadoAgora, setFechadoAgora] = useState(false);
  const [reaberto, setReaberto] = useState(false);
  const controle = useRef<HTMLButtonElement>(null);
  const conteudo = useRef<HTMLDivElement>(null);
  const veioDoControle = useRef(false);

  const pergunta = deveMostrarAviso(escolha, fechadoAntes || fechadoAgora, caminho);

  const fechar = () => {
    setReaberto(false);
    if (!pergunta) return;
    lembrarAvisoFechado();
    setFechadoAgora(true);
  };

  return (
    <>
      <div className="container-site pt-2 pb-24 lg:pb-6">
        {caminho === PAGINA_PRIVACIDADE ? (
          <a href="#escolha-medicao" className={classeControle}>
            Preferências de privacidade
          </a>
        ) : (
          <button
            ref={controle}
            type="button"
            aria-haspopup="dialog"
            className={classeControle}
            onClick={() => {
              veioDoControle.current = true;
              setReaberto(true);
            }}
          >
            Preferências de privacidade
          </button>
        )}
      </div>

      <Dialog.Root
        open={pergunta || reaberto}
        onOpenChange={(aberto) => {
          if (!aberto) fechar();
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="motion-overlay-enter fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
          <Dialog.Content
            ref={conteudo}
            aria-modal="true"
            className="motion-modal-enter bg-noite-950 border-noite-700 fixed inset-x-0 bottom-0 z-50 max-h-dvh overflow-y-auto overscroll-contain rounded-t-[length:var(--radius-card)] border-t px-5 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[var(--shadow-lift)] focus:outline-none sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:w-[calc(100vw-2rem)] sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[length:var(--radius-card)] sm:border sm:p-8"
            onOpenAutoFocus={(evento) => {
              // Foco na caixa, não em um dos botões, para não sugerir a resposta.
              evento.preventDefault();
              conteudo.current?.focus({ preventScroll: true });
            }}
            onCloseAutoFocus={(evento) => {
              evento.preventDefault();
              if (veioDoControle.current) {
                veioDoControle.current = false;
                controle.current?.focus({ preventScroll: true });
                return;
              }
              // Abriu sozinho: o teclado recomeça do topo da página.
              document.body.tabIndex = -1;
              document.body.focus({ preventScroll: true });
              document.body.removeAttribute("tabindex");
            }}
            onInteractOutside={(evento) => {
              // Tocar no fundo não responde à pergunta.
              if (pergunta) evento.preventDefault();
            }}
          >
            <Dialog.Title className="text-noite-50 text-[length:var(--text-h3)] font-semibold">
              Podemos medir sua visita?
            </Dialog.Title>
            <Dialog.Description className="text-noite-200 mt-3 text-[0.9375rem] leading-relaxed">
              Com a sua autorização, usamos cookies do Google Analytics e da Meta para
              saber o que funciona no site e nos anúncios. Nesse caso, se você enviar o
              formulário, a Meta também recebe seu telefone e e-mail em código. Dá para
              usar o site e falar com o Cláudio sem aceitar.
            </Dialog.Description>
            {!pergunta && <SituacaoMedicao className="mt-3" />}
            <BotoesMedicao className="mt-5" aoEscolher={() => setReaberto(false)} />
            <Link
              href={PAGINA_PRIVACIDADE}
              onClick={() => {
                veioDoControle.current = false;
                setReaberto(false);
              }}
              className="text-ouro-400 mt-2 inline-flex min-h-11 items-center text-sm underline underline-offset-4"
            >
              Privacidade
            </Link>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
