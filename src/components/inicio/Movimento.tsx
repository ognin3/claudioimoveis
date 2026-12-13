"use client";

import { createContext, useContext, useState } from "react";
import { Pause, Play } from "lucide-react";

// Uma escolha explícita vale só para esta visita. Nenhuma preferência do
// sistema é alterada e a próxima visita volta a respeitar o navegador.
const Preferencia = createContext({ ativo: false, alternar: () => {} });

export function Movimento({ children }: { children: React.ReactNode }) {
  const [ativo, setAtivo] = useState(false);
  return (
    <Preferencia.Provider value={{ ativo, alternar: () => setAtivo((a) => !a) }}>
      {children}
    </Preferencia.Provider>
  );
}

export function useMovimentoAtivado() {
  return useContext(Preferencia).ativo;
}

export function ControleMovimento() {
  const { ativo, alternar } = useContext(Preferencia);
  const Icone = ativo ? Pause : Play;
  return (
    <button
      className="controle-movimento"
      type="button"
      onClick={() => {
        // Ao soltar o painel fixo, mantenha a pessoa na mesma seção.
        window.scrollTo({ top: 0, behavior: "instant" });
        alternar();
      }}
    >
      <Icone size={16} fill="currentColor" aria-hidden />
      {ativo ? "Desativar animações" : "Ativar animações"}
    </button>
  );
}
