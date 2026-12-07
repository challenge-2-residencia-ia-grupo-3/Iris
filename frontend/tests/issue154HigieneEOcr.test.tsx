// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import IrisIntroPreviewPage from "../src/app/iris-intro-preview/page";
import {
  ALLOWED_EXTENSIONS,
  MAX_FILE_SIZE_BYTES,
  MAX_OCR_FILE_SIZE_BYTES,
  validateClientFileFormat,
} from "../src/services/materialsApi";

const notFoundMock = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});

vi.mock("next/navigation", () => ({
  notFound: () => notFoundMock(),
}));

vi.mock("../src/app/iris-intro-preview/IrisIntroPreviewClient", () => ({
  default: () => React.createElement("div", { "data-testid": "iris-intro-preview-client" }, "Preview Dev"),
}));

function makeSizedFile(name: string, type: string, sizeBytes: number): File {
  const file = new File(["x"], name, { type });
  Object.defineProperty(file, "size", { value: sizeBytes });
  return file;
}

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

  it("aplica limite diferenciado de 10 MB para .txt/.docx e 25 MB para .pdf e imagens OCR", () => {
    expect(MAX_FILE_SIZE_BYTES).toBe(10 * 1024 * 1024);
    expect(MAX_OCR_FILE_SIZE_BYTES).toBe(25 * 1024 * 1024);

    // Textuais (.txt, .docx): teto de 10 MB
    expect(validateClientFileFormat(makeSizedFile("atividade.txt", "text/plain", MAX_FILE_SIZE_BYTES)).valid).toBe(
      true
    );
    expect(
      validateClientFileFormat(
        makeSizedFile(
          "atividade.docx",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          MAX_FILE_SIZE_BYTES
        )
      ).valid
    ).toBe(true);

    const txtOver = validateClientFileFormat(makeSizedFile("grande.txt", "text/plain", MAX_FILE_SIZE_BYTES + 1));
    expect(txtOver.valid).toBe(false);
    expect(txtOver.errorCode).toBe("FILE_TOO_LARGE");
    expect(txtOver.errorMessage).toContain("10 MB");

    const docxOver = validateClientFileFormat(
      makeSizedFile(
        "grande.docx",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        MAX_FILE_SIZE_BYTES + 1
      )
    );
    expect(docxOver.valid).toBe(false);
    expect(docxOver.errorCode).toBe("FILE_TOO_LARGE");
    expect(docxOver.errorMessage).toContain("10 MB");

    // PDF e imagens OCR (.pdf, .png, .jpg, .jpeg): aceitam acima de 10 MB até 25 MB
    const midSize = 15 * 1024 * 1024;
    expect(validateClientFileFormat(makeSizedFile("prova.pdf", "application/pdf", midSize)).valid).toBe(true);
    expect(validateClientFileFormat(makeSizedFile("pagina.png", "image/png", MAX_OCR_FILE_SIZE_BYTES)).valid).toBe(
      true
    );
    expect(validateClientFileFormat(makeSizedFile("foto.jpg", "image/jpeg", MAX_OCR_FILE_SIZE_BYTES)).valid).toBe(true);
    expect(validateClientFileFormat(makeSizedFile("scan.jpeg", "image/jpeg", MAX_OCR_FILE_SIZE_BYTES)).valid).toBe(
      true
    );

    const pdfOver = validateClientFileFormat(
      makeSizedFile("enorme.pdf", "application/pdf", MAX_OCR_FILE_SIZE_BYTES + 1)
    );
    expect(pdfOver.valid).toBe(false);
    expect(pdfOver.errorCode).toBe("FILE_TOO_LARGE");
    expect(pdfOver.errorMessage).toContain("25 MB");

    const pngOver = validateClientFileFormat(makeSizedFile("enorme.png", "image/png", MAX_OCR_FILE_SIZE_BYTES + 1));
    expect(pngOver.valid).toBe(false);
    expect(pngOver.errorCode).toBe("FILE_TOO_LARGE");
    expect(pngOver.errorMessage).toContain("25 MB");
  });
});
