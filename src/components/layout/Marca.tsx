import { site } from "@/lib/site";

export function Marca() {
  const [nome, complemento] = site.nome.split(" ");
  return (
    <span className="text-noite-50 inline-flex items-center gap-2.5">
      <svg
        aria-hidden
        viewBox="0 0 44 46"
        className="text-ouro-400 h-10 w-auto sm:h-11"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
      >
        <path d="M2 43V18l13-7v32M8 43V22l7-4M21 43V3l12 7v33M27 43V13l6 4M39 43V20l4 2.5V43" />
      </svg>
      <span className="flex flex-col items-center leading-none">
        <span className="font-display text-[1.65rem] tracking-[-0.04em] sm:text-[1.9rem]">
          {nome}{" "}
        </span>
        <span className="text-ouro-300 mt-1 pl-[.32em] text-[.56rem] font-bold tracking-[.32em] uppercase sm:text-[.64rem]">
          {complemento}
        </span>
      </span>
    </span>
  );
}
