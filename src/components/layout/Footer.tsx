import { IconeWhatsApp } from "@/components/ui/IconeWhatsApp";
import { Marca } from "./Marca";
import Link from "next/link";
import type { Route } from "next";
import { Mail } from "lucide-react";
import { linkWhatsApp } from "@/lib/whatsapp";
import { site } from "@/lib/site";

/**
 * O lucide-react v1 removeu os icones de marca (Instagram, Facebook...) por
 * questao de licenca, entao o glifo vai inline. Mesmo caso do WhatsAppFAB.
 */
function IconeInstagram({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069M12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0m0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324M12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8m6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881" />
    </svg>
  );
}

/**
 * Rodape. O CRECI e OBRIGATORIO em todas as paginas — exigencia do conselho.
 * Nao remover, nao esconder atras de accordion. Ver CLAUDE.md secao 5.7.
 *
 * `use cache` por causa do ano no copyright: sob Cache Components, `new Date()`
 * num Server Component e considerado nao-deterministico e quebra o prerender.
 * Cachear e o caminho que a doc indica — todo mundo ve o mesmo ano, que muda
 * na proxima revalidacao. A alternativa (`connection()`) tornaria o rodape
 * dinamico em TODAS as paginas, o que seria absurdo por causa de um numero.
 */
export async function Footer() {
  "use cache";
  const ano = new Date().getFullYear();

  return (
    <footer className="bg-noite-950 text-noite-300 border-noite-800 border-t">
      <div className="container-site py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <Link href="/">
              <Marca />
            </Link>
            <p className="text-noite-400 mt-3 max-w-sm text-sm leading-relaxed">
              {site.bio}
            </p>
          </div>

          <div>
            <p className="text-noite-50 font-sans text-sm font-semibold">Contato</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a
                  data-whatsapp="rodape"
                  href={linkWhatsApp()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-whatsapp text-noite-300 inline-flex items-center gap-2 transition-colors"
                >
                  <IconeWhatsApp className="size-4 shrink-0" />
                  {site.whatsappExibicao}
                </a>
              </li>
              <li>
                <a
                  href={site.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-noite-300 hover:text-noite-50 inline-flex items-center gap-2 transition-colors"
                >
                  <IconeInstagram className="size-4 shrink-0" />
                  {site.instagramHandle}
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${site.email}`}
                  className="text-noite-300 hover:text-noite-50 inline-flex items-center gap-2 break-all transition-colors"
                >
                  <Mail className="size-4 shrink-0" aria-hidden />
                  {site.email}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-noite-50 font-sans text-sm font-semibold">Navegação</p>
            <ul className="text-noite-400 mt-3 space-y-2 text-sm">
              <li>
                <Link href="/imoveis" className="hover:text-ouro-300 transition-colors">
                  Ver imóveis
                </Link>
              </li>
              <li>
                <Link
                  href={"/sobre" as Route}
                  className="hover:text-ouro-300 transition-colors"
                >
                  Sobre o Cláudio
                </Link>
              </li>
              <li>
                <Link
                  href={"/contato" as Route}
                  className="hover:text-ouro-300 transition-colors"
                >
                  Contato
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-noite-800 mt-12 flex flex-col gap-4 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
          {/* CRECI: obrigatorio, sempre visivel. */}
          <p className="text-noite-200 font-sans text-sm font-medium">{site.creci}</p>
          <div className="text-noite-400 flex flex-wrap items-center gap-x-5 gap-y-2 font-sans text-xs">
            <Link href="/privacidade" className="hover:text-noite-50 transition-colors">
              Política de privacidade
            </Link>
            <span>
              © {ano} {site.nome}
            </span>
          </div>
        </div>

        <p className="text-noite-500 mt-6 font-sans text-xs leading-relaxed">
          Imagens meramente ilustrativas. Os empreendimentos apresentados são de
          responsabilidade das respectivas construtoras e estão sujeitos a alteração e à
          disponibilidade de unidades.
        </p>
      </div>
    </footer>
  );
}
