import type { Metadata } from "next";
import { IrisDeck } from "@/components/sobre/IrisDeck";

export const metadata: Metadata = {
  title: "Sobre o Íris — Apresentação Final (RES IA ELD UNB)",
  description:
    "Apresentação interativa da Plataforma Íris para a banca final (15 min): problema e proposta, arquitetura multiagente com RAG, demonstração em produção, CI/CD e custos, monitoramento/drift e avaliação com baselines.",
};

export default function SobrePage() {
  return <IrisDeck />;
}
