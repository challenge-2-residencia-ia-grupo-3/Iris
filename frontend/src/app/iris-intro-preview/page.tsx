import { notFound } from "next/navigation";
import IrisIntroPreviewClient from "./IrisIntroPreviewClient";

export const dynamic = "force-dynamic";

/**
 * Rota de pré-visualização da abertura da marca Íris restrita exclusivamente
 * ao ambiente de desenvolvimento (Issue #154 — Higiene de Rotas).
 * Em produção (`next build` / `next start`), retorna HTTP 404.
 */
export default function IrisIntroPreviewPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }
  return <IrisIntroPreviewClient />;
}
