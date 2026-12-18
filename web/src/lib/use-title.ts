import { useEffect } from "react";

const BASE = "HastyDEV";

/** Título da aba por página, para histórico, favoritos e leitores de tela. */
export function useTitle(title?: string | null) {
  useEffect(() => {
    document.title = title ? `${title} | ${BASE}` : `${BASE}: desafios reais para quem está começando`;
  }, [title]);
}
