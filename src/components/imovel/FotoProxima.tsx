"use client";

import { useCallback, useState, type ReactNode } from "react";

/**
 * O lazy nativo pode baixar várias fileiras fora da tela. Reserve a área no CSS
 * e monte a foto pouco antes de ela aparecer. Sem scripts, use o lazy nativo.
 */
export function FotoProxima({
  children,
  prioridade = false,
}: {
  children: ReactNode;
  prioridade?: boolean;
}) {
  const [proxima, setProxima] = useState(false);
  const observar = useCallback((elemento: HTMLSpanElement) => {
    if (!("IntersectionObserver" in window)) {
      setProxima(true);
      return;
    }
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada.isIntersecting) return;
        observador.disconnect();
        setProxima(true);
      },
      // O trilho desloca imagens também na horizontal. Antecipe uma coluna
      // e a primeira fileira enquanto a última cena ainda está na tela.
      {
        rootMargin:
          elemento.closest("#destaques") &&
          window.matchMedia("(prefers-reduced-motion: no-preference)").matches
            ? "650px"
            : "280px 0px",
      },
    );
    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);

  if (prioridade || proxima) return children;
  return (
    <span ref={observar} className="absolute inset-0">
      <noscript>{children}</noscript>
    </span>
  );
}
