import type { Metadata } from "next";
import { IrisDeck } from "@/components/sobre/IrisDeck";

export const metadata: Metadata = {
  title: "Sobre o Íris — Apresentação da Plataforma",
  description:
    "Apresentação interativa da Plataforma Íris: produto, arquitetura multiagente com RAG científico e validação objetiva de IA (RNF-04 a RNF-08).",
};

export default function SobrePage() {
  return <IrisDeck />;
}
