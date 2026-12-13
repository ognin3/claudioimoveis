import Form from "next/form";
import {
  BedDouble,
  Building2,
  ChevronDown,
  MapPin,
  Search,
  type LucideIcon,
} from "lucide-react";
import { ROTULOS_QUARTOS } from "@/lib/filtros";
import { rotuloStatus } from "@/components/ui/Badge";
import type { RegiaoResumo } from "@/types/imovel";

function Campo({
  nome,
  titulo,
  Icone,
  children,
}: {
  nome: string;
  titulo: string;
  Icone: LucideIcon;
  children: React.ReactNode;
}) {
  return (
    <label className="campo-busca group relative grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-none py-2 transition-colors focus-within:bg-white/5 hover:bg-white/5 sm:rounded-lg sm:px-3 lg:gap-x-4 lg:px-5">
      <Icone
        className="text-ouro-400 row-span-2 size-5 lg:size-6"
        strokeWidth={1.6}
        aria-hidden
      />
      <span className="text-noite-50 text-sm font-bold sm:text-[.95rem]">{titulo}</span>
      <ChevronDown
        aria-hidden
        className="text-noite-300 group-hover:text-ouro-300 row-span-2 size-4"
      />
      <select
        className="text-noite-300 w-full cursor-pointer appearance-none truncate bg-transparent text-[.82rem] outline-none lg:text-sm"
        name={nome}
        defaultValue=""
      >
        {children}
      </select>
    </label>
  );
}

export function Busca({ regioes }: { regioes: RegiaoResumo[] }) {
  return (
    <Form
      action="/imoveis"
      prefetch={false}
      role="search"
      aria-label="Buscar imóveis"
      className="busca"
    >
      <Campo nome="regiao" titulo="Localização" Icone={MapPin}>
        <option value="">Todas as regiões</option>
        {[...regioes]
          .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
          .map((r) => (
            <option key={r.slug} value={r.slug}>
              {r.nome}
            </option>
          ))}
      </Campo>
      <Campo nome="quartos" titulo="Quartos" Icone={BedDouble}>
        <option value="">Qualquer</option>
        {ROTULOS_QUARTOS.map((q) => (
          <option key={q.valor} value={q.valor}>
            {q.rotulo}
          </option>
        ))}
      </Campo>
      <Campo nome="status" titulo="Estágio da obra" Icone={Building2}>
        <option value="">Todos</option>
        {Object.entries(rotuloStatus).map(([valor, nome]) => (
          <option key={valor} value={valor}>
            {nome}
          </option>
        ))}
      </Campo>
      <button
        type="submit"
        className="motion-button bg-ouro-400 text-noite-950 hover:bg-ouro-300 flex min-h-13 items-center justify-center gap-2.5 rounded-[.7rem] px-5 text-[.95rem] font-bold md:min-h-15 lg:px-8"
      >
        <Search className="size-5" aria-hidden />
        Buscar imóveis
      </button>
    </Form>
  );
}
