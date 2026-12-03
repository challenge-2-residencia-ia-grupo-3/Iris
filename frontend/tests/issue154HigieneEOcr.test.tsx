// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import IrisIntroPreviewPage from "../src/app/iris-intro-preview/page";
import { ALLOWED_EXTENSIONS, validateClientFileFormat } from "../src/services/materialsApi";

const notFoundMock = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});

vi.mock("next/navigation", () => ({
  notFound: () => notFoundMock(),
}));

vi.mock("../src/app/iris-intro-preview/IrisIntroPreviewClient", () => ({
  default: () => React.createElement("div", { "data-testid": "iris-intro-preview-client" }, "Preview Dev"),
}));

describe("Issue #154 — Higiene de rotas e suporte de imagens/OCR na Etapa 1", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    notFoundMock.mockClear();
  });

  it("restringe /iris-intro-preview com notFound() (404) em produção", () => {
    vi.stubEnv("NODE_ENV", "production");

    expect(() => IrisIntroPreviewPage()).toThrow("NEXT_NOT_FOUND");
    expect(notFoundMock).toHaveBeenCalledTimes(1);
  });

  it("permite renderizar /iris-intro-preview em ambiente development", () => {
    vi.stubEnv("NODE_ENV", "development");

    const element = IrisIntroPreviewPage();
    expect(element).toBeTruthy();
    expect(notFoundMock).not.toHaveBeenCalled();
  });

  it("aceita extensões de imagem (.png, .jpg, .jpeg) e rejeita formatos não suportados na Etapa 1", () => {
    expect(ALLOWED_EXTENSIONS).toEqual([".pdf", ".docx", ".txt", ".png", ".jpg", ".jpeg"]);

    const png = new File(["fake-png-bytes"], "prova.png", { type: "image/png" });
    const jpg = new File(["fake-jpg-bytes"], "atividade.jpg", { type: "image/jpeg" });
    const jpeg = new File(["fake-jpeg-bytes"], "folha.jpeg", { type: "image/jpeg" });
    const csv = new File(["a,b,c"], "planilha.csv", { type: "text/csv" });
    const vazio = new File([], "vazio.png", { type: "image/png" });

    expect(validateClientFileFormat(png).valid).toBe(true);
    expect(validateClientFileFormat(jpg).valid).toBe(true);
    expect(validateClientFileFormat(jpeg).valid).toBe(true);

    const csvRes = validateClientFileFormat(csv);
    expect(csvRes.valid).toBe(false);
    expect(csvRes.errorCode).toBe("UNSUPPORTED_FORMAT");

    const vazioRes = validateClientFileFormat(vazio);
    expect(vazioRes.valid).toBe(false);
    expect(vazioRes.errorCode).toBe("EMPTY_FILE");
  });
});
