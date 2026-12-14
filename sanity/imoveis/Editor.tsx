import { useState, useRef, useEffect } from "react";
import {
  insert,
  set,
  setIfMissing,
  useClient,
  type FormPatch,
  type ObjectInputProps,
} from "sanity";
import { apiVersion } from "../env";
import { Kit } from "./Kit";
import { limpar, pendencias, resumo, slugDe, type Cadastro } from "./campanha";

const chave = () => crypto.randomUUID().replaceAll("-", "").slice(0, 16);
const estilos = `
.ci-edit{box-sizing:border-box;background:#121614;color:#fffbef;border:1px solid #685739;padding:18px;border-radius:16px;margin:0 0 20px;font:14px/1.55 var(--font-manrope,sans-serif);container-type:inline-size}
.ci-edit h2{font:500 26px var(--font-fraunces,serif);letter-spacing:-.02em;margin:0}
.ci-edit p{margin:9px 0;color:#dedad1;overflow-wrap:anywhere}
.ci-edit small{color:#edca8d;font-weight:bold;font-size:12px}
.ci-edit .ci-bar{height:4px;border-radius:3px;background:#373936;overflow:hidden;margin-top:11px}
.ci-bar span{display:block;height:100%;background:#edca8d;transition:width .25s}
.ci-edit button,.ci-edit select,.ci-edit input,.ci-edit textarea{box-sizing:border-box;border:1px solid #675b42;background:#202522;color:#fff9ef;font:inherit;font-size:14px;padding:9px 12px;border-radius:8px;max-width:100%;display:block}
.ci-edit button{display:inline-block;cursor:pointer;margin:6px 7px 4px 0;font-weight:700}
.ci-edit button:not(:disabled):hover{border-color:#f7d494;filter:brightness(1.13)}
.ci-edit button.ci-gold{background:#edca8d;color:#121412}
.ci-edit :disabled{opacity:.58;cursor:default}
.ci-edit label{display:block;font-weight:600;margin-top:8px;min-width:0}
.ci-edit :is(select,input,textarea){width:100%;margin:4px 0 6px;font-weight:400}
.ci-edit :is(input,textarea):read-only{background:#171b19}
.ci-edit :focus-visible{outline:2px solid #ffdda2;outline-offset:2px}
.ci-edit .ci-grade{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 18px;margin-top:12px}
.ci-edit .ci-grade>div{min-width:0}
.ci-edit .ci-kit{border-top:1px solid #675b42;margin-top:14px}
@container(max-width: 460px){.ci-edit .ci-grade{grid-template-columns:minmax(0,1fr)}}
`;

export function EditorImovel(props: ObjectInputProps) {
  const dados: Cadastro = props.value ?? {};
  const client = useClient({ apiVersion });
  const [local, setLocal] = useState({ id: "", nome: "" });
  const [kit, abrir] = useState(false);
  const [progresso, informar] = useState("");
  const [ocupado, ocupar] = useState(false);
  const seletor = useRef<HTMLInputElement>(null);
  const id = dados.regiao?._ref;
  const regiao = id === local.id ? local.nome : "";
  const atual = useRef(props);
  useEffect(() => {
    atual.current = props;
  }, [props]);
  const envio = useRef(0);
  const documentoId = props.value?._id?.replace(/^drafts\./, "");
  useEffect(
    () => () => {
      envio.current++;
    },
    [documentoId],
  );
  useEffect(() => {
    if (!id) return;
    let ativo = true;
    client
      .getDocument<{ nome: string }>(id)
      .then((doc) => {
        if (ativo) setLocal({ id, nome: limpar(doc?.nome) });
      })
      .catch(() => {
        if (ativo) setLocal({ id, nome: "" });
      });
    return () => {
      ativo = false;
    };
  }, [id, client]);
  const faltam = pendencias(dados);
  const pronto = !faltam.length && !!regiao;
  const r = resumo(dados, regiao);
  const completar = !!(
    r.nome &&
    (!dados.slug?.current ||
      (regiao && r.quartos && (!dados.chamada || !dados.descricao?.length)))
  );
  function preencher() {
    const patches: FormPatch[] = [];
    const slug = slugDe(r.nome);
    if (!dados.slug?.current && slug)
      patches.push(set({ _type: "slug", current: slug }, ["slug"]));
    if (regiao && r.quartos) {
      if (!dados.chamada) patches.push(set(r.chamada, ["chamada"]));
      if (!dados.descricao?.length)
        patches.push(
          set(
            [
              {
                _type: "block",
                _key: chave(),
                style: "normal",
                markDefs: [],
                children: [
                  { _type: "span", _key: chave(), text: r.descricao, marks: [] },
                ],
              },
            ],
            ["descricao"],
          ),
        );
    }
    if (patches.length) props.onChange(patches);
    informar("Confira o link e os textos preenchidos antes de publicar.");
  }
  async function enviar(arquivos: File[]) {
    if (ocupado || props.readOnly || !arquivos.length) return;
    const vaga =
      Math.max(0, 12 - (dados.galeria?.length ?? 0)) + (dados.capa?.asset?._ref ? 0 : 1);
    if (arquivos.length > vaga) {
      informar(`Neste lote cabem mais ${vaga} fotos. As plantas têm um campo próprio.`);
      return;
    }
    if (
      arquivos.some(
        (f) =>
          !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
          f.size > 20 * 1024 * 1024,
      )
    ) {
      informar("Escolha apenas JPG, PNG ou WebP com até 20 MB por arquivo.");
      return;
    }
    ocupar(true);
    const lote = ++envio.current;
    const enviados = new Set<string>();
    let usouCapa = false;
    let repetidos = 0,
      erros = 0;
    try {
      for (const [i, f] of arquivos.entries()) {
        if (lote !== envio.current || atual.current.readOnly) return;
        informar(`Enviando ${i + 1} de ${arquivos.length}. Mantenha a ficha aberta.`);
        try {
          const asset = await client.assets.upload("image", f, {
            preserveFilename: false,
            timeout: 90000,
          });
          if (lote !== envio.current || atual.current.readOnly) return;
          const doc: Cadastro = atual.current.value ?? {};
          if (
            enviados.has(asset._id) ||
            doc.capa?.asset?._ref === asset._id ||
            doc.galeria?.some((item) => item.asset?._ref === asset._id)
          ) {
            repetidos++;
            continue;
          }
          const foto = { _type: "image", asset: { _type: "reference", _ref: asset._id } };
          if (!usouCapa && !doc.capa?.asset?._ref) {
            atual.current.onChange(set(foto, ["capa"]));
            usouCapa = true;
          } else {
            atual.current.onChange([
              setIfMissing([], ["galeria"]),
              insert([{ ...foto, _key: chave() }], "after", ["galeria", -1]),
            ]);
          }
          enviados.add(asset._id);
        } catch {
          erros++;
        }
      }
      informar(
        `Adicionadas (${enviados.size}). Repetidas (${repetidos}). Falhas (${erros}). ${erros ? "Repita o lote para tentar novamente." : "Confira a capa e descreva as imagens na aba Fotos."}`,
      );
    } finally {
      ocupar(false);
    }
  }
  return (
    <>
      <style>{estilos}</style>
      <section className="ci-edit" aria-label="Assistente de cadastro">
        <small>CLÁUDIO IMÓVEIS　 /　 {7 - faltam.length} de 7</small>
        <h2>{r.nome || "Novo imóvel"}</h2>
        <div className="ci-bar">
          <span style={{ width: `${(100 * (7 - faltam.length)) / 7}%` }} />
        </div>
        <p>
          {faltam.length
            ? `Complete os campos de ${faltam.join(", ")}.`
            : `${r.fase} · ${r.chamada}${r.area ? " · " + r.area : ""}`}
        </p>
        {id === local.id && !regiao && (
          <p>Confira se a região selecionada já está publicada.</p>
        )}
        {!props.readOnly && (
          <>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              style={{ display: "none" }}
              ref={seletor}
              onChange={(e) => {
                const fotos = Array.from(e.target.files ?? []);
                e.target.value = "";
                void enviar(fotos);
              }}
            />
            <button
              type="button"
              className="ci-gold"
              disabled={ocupado}
              onClick={() => seletor.current?.click()}
            >
              Enviar fotos em lote
            </button>
            <button type="button" disabled={!completar || ocupado} onClick={preencher}>
              Completar link e textos
            </button>
          </>
        )}
        <button
          type="button"
          disabled={!pronto || ocupado}
          aria-expanded={kit && pronto}
          onClick={() => abrir(!kit)}
        >
          {kit && pronto ? "Fechar kit" : "Posts e briefing"}
        </button>
        <p role="status">
          {progresso ||
            (dados.capa?.asset?._ref
              ? "A capa será mantida. Novas fotos entram na galeria."
              : "Escolha a capa primeiro. As demais fotos entram na galeria.")}
        </p>
        <p>
          {dados.publicado
            ? "Revise os dados e publique para atualizar a ficha."
            : "Rascunho. Para aparecer no site, ative Exibir no site e publique."}
        </p>
        {kit && pronto && <Kit key={documentoId} dados={dados} regiao={regiao} />}
      </section>
      {props.renderDefault(props)}
    </>
  );
}
