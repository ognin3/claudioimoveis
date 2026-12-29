import { linkWhatsApp } from "@/lib/whatsapp";
import { IconeWhatsApp } from "@/components/ui/IconeWhatsApp";

/**
 * Botao flutuante de WhatsApp. Fica fora do funil de captura de proposito:
 * o caminho principal de conversao e o formulario (que grava o lead antes de
 * mandar para o zap). Este e o atalho para quem ja decidiu falar agora.
 *
 * Server Component: e so uma ancora, nao precisa de JS.
 */
export function WhatsAppFAB({
  imovel,
}: {
  imovel?: { slug: string; nome: string; bairro: string };
}) {
  return (
    <a
      data-whatsapp="botao-flutuante"
      data-imovel={imovel?.slug}
      href={linkWhatsApp(
        imovel ? { tipo: "imovel", nome: imovel.nome, bairro: imovel.bairro } : undefined,
      )}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Falar com o Cláudio no WhatsApp"
      className="whatsapp-fab bg-whatsapp hover:bg-whatsapp-dark focus-visible:outline-whatsapp-dark text-noite-950 relative grid size-14 shrink-0 place-items-center rounded-full shadow-[var(--shadow-lift)] focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <IconeWhatsApp className="size-7" />
    </a>
  );
}
