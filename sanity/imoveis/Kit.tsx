import { useEffect, useRef, useState } from "react";
import { site } from "../../src/lib/site";
import { prepararConteudo } from "../../src/lib/sanity/apresentacao";
import { urlImagem } from "../../src/lib/sanity/image";
import {
  material,
  modelos,
  formatos,
  resumo,
  opcoes,
  slugDe,
  type Cadastro,
  type Foto,
} from "./campanha";
import { criarArte } from "./arte";

export function Kit({ dados, regiao }: { dados: Cadastro; regiao: string }) {
  const [modelo, setModelo] = useState<(typeof modelos)[number]>(modelos[0]);
  const [formato, setFormato] = useState<(typeof formatos)[number]>(formatos[0]);
  const [origem, setOrigem] = useState<"instagram" | "facebook">("instagram");
  const [imagem, setImagem] = useState("");
  const [planta, setPlanta] = useState(0);
  const [plano, setPlano] = useState("");
  const [aviso, setAviso] = useState("");
  const [estado, setEstado] = useState("Carregando foto…");
  const tela = useRef<HTMLCanvasElement>(null);
  const lista = opcoes(dados);
  const op = lista[planta] ? planta : 0;
  const fotos = [dados.capa, ...(dados.galeria ?? [])].filter(
    (f): f is Foto => !!f?.asset?._ref,
  );
  const foto = fotos.find((f) => f.asset?._ref === imagem) ?? fotos[0];
  const r = resumo(dados, regiao, op);
  const { legenda, titulo, url, briefing } = material(dados, r, site, modelo, origem);
  const nomeArquivo = [slugDe(r.nome), slugDe(modelo), formato.toLowerCase()].join("-");
  const fonte = foto?.asset?._ref;
  const foco = foto?.hotspot;
  const conteudo = JSON.stringify(r);
  useEffect(() => {
    let ativo = true;
    async function desenhar() {
      setEstado("Carregando foto…");
      try {
        if (!fonte) throw Error();
        const original = urlImagem(fonte).url();
        const { url } = prepararConteudo({ url: original.split("?")[0], aspecto: 1 });
        const src = new URL(url);
        src.searchParams.set("w", "1920");
        src.searchParams.set("fit", "max");
        src.searchParams.set("q", "92");
        src.searchParams.set("fm", "jpg");
        const dupla = document.createElement("canvas");
        await criarArte(
          dupla,
          src.href,
          JSON.parse(conteudo),
          site,
          modelo,
          formato,
          foco,
        );
        const c = tela.current;
        if (!ativo || !c) return;
        c.width = dupla.width;
        c.height = dupla.height;
        c.getContext("2d")!.drawImage(dupla, 0, 0);
        setEstado("");
      } catch {
        if (ativo)
          setEstado(
            "Não foi possível carregar a foto. Confira a conexão ou escolha outra imagem.",
          );
      }
    }
    void desenhar();
    return () => {
      ativo = false;
    };
  }, [fonte, conteudo, modelo, formato, foco]);
  function baixar(blob: Blob, arquivo: string) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = arquivo;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  function exportar() {
    try {
      tela.current?.toBlob(
        (blob) => {
          if (blob) baixar(blob, nomeArquivo + ".jpg");
          else setAviso("Não foi possível exportar a imagem.");
        },
        "image/jpeg",
        0.95,
      );
    } catch {
      setAviso("O navegador bloqueou a exportação. Confira a origem da foto.");
    }
  }
  async function copiar(texto: string) {
    try {
      await navigator.clipboard.writeText(texto);
      setAviso("Copiado.");
    } catch {
      setAviso("Selecione o texto e copie manualmente.");
    }
  }
  return (
    <section className="ci-kit" onChange={() => setAviso("")}>
      <div className="ci-grade">
        <label>
          Modelo
          <select
            value={modelo}
            onChange={(e) => setModelo(e.target.value as typeof modelo)}
          >
            {modelos.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        <label>
          Formato
          <select
            value={formato}
            onChange={(e) => setFormato(e.target.value as typeof formato)}
          >
            {formatos.map((f) => (
              <option key={f} value={f}>
                {f} {f === "Feed" ? "1080 × 1350" : "1080 × 1920"}
              </option>
            ))}
          </select>
        </label>
        <label>
          Foto
          <select value={foto?.asset?._ref} onChange={(e) => setImagem(e.target.value)}>
            {fotos.map((f, i) => (
              <option key={f._key ?? i} value={f.asset?._ref}>
                {i === 0 ? "Capa" : `Foto ${i}`} {f.alt ?? ""}
              </option>
            ))}
          </select>
        </label>
        <label>
          Planta
          <select value={op} onChange={(e) => setPlanta(Number(e.target.value))}>
            {lista.map((t, i) => (
              <option key={i} value={i}>
                {t.rotulo}{" "}
                {t.areaPrivativa ? `(${t.areaPrivativa.toLocaleString("pt-BR")} m²)` : ""}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="ci-grade">
        <div>
          {estado && <p role="status">{estado}</p>}
          <canvas
            hidden={!!estado}
            ref={tela}
            aria-label={titulo}
            style={{ width: "100%", height: "auto", borderRadius: 10 }}
          />
          <button
            type="button"
            disabled={!!estado}
            className="ci-gold"
            onClick={exportar}
          >
            Baixar JPG
          </button>
        </div>
        <div>
          <label>
            Título
            <input readOnly value={titulo} onFocus={(e) => e.currentTarget.select()} />
          </label>
          <label>
            Legenda
            <textarea
              readOnly
              rows={8}
              value={legenda}
              onFocus={(e) => e.currentTarget.select()}
            />
          </label>
          <button type="button" onClick={() => copiar(legenda)}>
            Copiar legenda
          </button>
          <label>
            Canal
            <select
              value={origem}
              onChange={(e) => setOrigem(e.target.value as typeof origem)}
            >
              <option value="instagram">Instagram</option>
              <option value="facebook">Facebook</option>
            </select>
          </label>
          {url && (
            <>
              <label>
                Link da ficha
                <input readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
              </label>
              <button type="button" onClick={() => copiar(url)}>
                Copiar link
              </button>
            </>
          )}
          <label>
            Planejamento interno
            <textarea
              rows={4}
              placeholder="Verba, datas, área e responsável"
              value={plano}
              onChange={(e) => setPlano(e.target.value)}
            />
          </label>
          <p>Estas notas entram só no arquivo baixado. Não ficam salvas no cadastro.</p>
          <button
            type="button"
            onClick={() =>
              baixar(
                new Blob(
                  [
                    briefing,
                    plano.trim() ? "\n\nPLANEJAMENTO INTERNO\n" + plano.trim() : "",
                  ],
                  { type: "text/plain;charset=utf-8" },
                ),
                nomeArquivo + "-briefing.txt",
              )
            }
          >
            Baixar briefing
          </button>
          <p role="status">{aviso}</p>
        </div>
      </div>
      <p>
        O material usa os dados em edição. Antes de anunciar, confira a planta, os
        direitos das fotos, o registro, os textos exigidos e a disponibilidade. Abra a
        ficha publicada em uma janela anônima e teste o contato.
      </p>
    </section>
  );
}
