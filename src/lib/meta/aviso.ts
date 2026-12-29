import type { EscolhaMarketing } from "./consent";

const CHAVE_FECHADO = "claudio-aviso-medicao-fechado";

/** Nesta página as opções ficam no próprio texto, sem nada por cima. */
export const PAGINA_PRIVACIDADE = "/privacidade";

export function deveMostrarAviso(
  escolha: EscolhaMarketing | null,
  fechado: boolean,
  caminho: string,
) {
  return escolha === "unknown" && !fechado && caminho !== PAGINA_PRIVACIDADE;
}

/** Fechar sem escolher não é aceite nem recusa: só adia a pergunta nesta sessão. */
export function lembrarAvisoFechado() {
  try {
    sessionStorage.setItem(CHAVE_FECHADO, "1");
  } catch {
    /* Sem armazenamento, vale só enquanto a página estiver aberta. */
  }
}

export function avisoFoiFechado() {
  try {
    return sessionStorage.getItem(CHAVE_FECHADO) === "1";
  } catch {
    return false;
  }
}
