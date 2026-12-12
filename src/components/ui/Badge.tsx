import { cn } from "@/lib/utils";

export type StatusImovel = "lancamento" | "obras" | "pronto";

export const rotuloStatus: Record<StatusImovel, string> = {
  lancamento: "Lançamento",
  obras: "Em obras",
  pronto: "Pronto para morar",
};

export function BadgeStatus({
  status,
  className,
}: {
  status: StatusImovel;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "bg-noite-950/85 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "size-1.5 rounded-full",
          status === "pronto"
            ? "bg-status-pronto"
            : status === "obras"
              ? "bg-status-obras"
              : "bg-ouro-400",
        )}
      />
      {rotuloStatus[status]}
    </span>
  );
}

/** Selo neutro para construtora, bairro, nº de vagas etc. */
export function Badge({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "bg-noite-900 inline-flex items-center rounded-[length:var(--radius-pill)] px-2.5 py-1",
        "text-noite-300 ring-noite-800 font-sans text-xs font-medium ring-1 ring-inset",
        className,
      )}
    >
      {children}
    </span>
  );
}
