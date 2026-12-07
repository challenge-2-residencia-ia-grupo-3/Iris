/**
 * Cliente HTTP de integração entre o Frontend Next.js e o Backend FastAPI (`backend/src/iris/api/routes/materials.py`).
 *
 * Endpoints consumidos (História 1.1.1 — Issue #4):
 * - POST /api/v1/materials/text
 * - POST /api/v1/materials/upload
 */

export type MaterialSourceType =
  | "text"
  | "txt"
  | "pdf"
  | "docx"
  | "png"
  | "jpg"
  | "jpeg"
  | "scanned_pdf"
  | "mixed_pdf";

export interface MaterialMetadata {
  source_type: MaterialSourceType;
  char_count: number;
  word_count: number;
  sanitized: boolean;
  pii_removed_count: number;
  filename?: string | null;
  estimated_tokens?: number;
}

export interface RawContentMetadata {
  filename?: string | null;
  total_pages?: number;
  scanned_pages?: number;
  mixed_pages?: number;
  textual_pages?: number;
  partial_extraction?: boolean;
  failed_pages?: number[];
  unreadable_pages?: number[];
  ocr_unavailable_pages?: number[];
  [key: string]: unknown;
}

export interface RawContentContract {
  text: string;
  source_type: MaterialSourceType;
  metadata?: RawContentMetadata | null;
  pii_sanitized?: boolean;
}

export interface PageVisualAnalysis {
  page_number: number;
  page_type: string;
  width: number;
  height: number;
  edge_density: number;
  whitespace_ratio: number;
  contrast_ratio: number;
  clutter_level: string;
  possible_visual_clutter: boolean;
  legibility_status?: string;
  rejection_reason?: string | null;
}

export interface VisualAnalysisReport {
  overall_clutter_level?: string;
  has_high_clutter?: boolean;
  total_pages_analyzed?: number;
  flagged_pages?: number[];
  pages?: PageVisualAnalysis[];
  notes?: string | null;
}

export interface MaterialResponse {
  status: string;
  message: string;
  raw_text: string;
  metadata: MaterialMetadata;
  raw_content?: RawContentContract | null;
  visual_analysis?: VisualAnalysisReport | null;
}

export interface PartialProcessingNotice {
  title: string;
  message: string;
  notes: string[];
  affectedPages: number[];
}

function collectValidPages(...lists: Array<unknown>): number[] {
  const pages = new Set<number>();
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (typeof item === "number" && Number.isInteger(item) && item > 0) {
        pages.add(item);
      }
    }
  }
  return Array.from(pages).sort((a, b) => a - b);
}

/**
 * Identifica se a resposta de upload indica processamento parcial (ex.: página digitalizada
 * que falhou no OCR ou não teve texto legível, enquanto o restante do documento foi aceito)
 * e monta o aviso estruturado sem duplicar mensagens.
 */
export function extractPartialProcessingNotice(
  response: MaterialResponse | null | undefined
): PartialProcessingNotice | null {
  if (!response || typeof response !== "object") return null;

  const rawMeta = response.raw_content?.metadata;
  const affectedPages = collectValidPages(
    rawMeta?.failed_pages,
    rawMeta?.unreadable_pages,
    rawMeta?.ocr_unavailable_pages
  );
  const backendMessage = typeof response.message === "string" ? response.message.trim() : "";

  const isPartial =
    rawMeta?.partial_extraction === true ||
    affectedPages.length > 0 ||
    /processado parcialmente/i.test(backendMessage);

  if (!isPartial) return null;

  const fallbackMessage =
    affectedPages.length === 1
      ? `A página ${affectedPages[0]} não pôde ser processada integralmente. Confira o texto extraído antes de prosseguir.`
      : affectedPages.length > 1
      ? `As páginas ${affectedPages.join(", ")} não puderam ser processadas integralmente. Confira o texto extraído antes de prosseguir.`
      : "Uma ou mais páginas não puderam ser processadas integralmente. Confira o texto extraído antes de prosseguir.";

  const primaryMessage = backendMessage || fallbackMessage;
  const normalizedPrimary = primaryMessage.toLowerCase();

  const rawNotes =
    typeof response.visual_analysis?.notes === "string" ? response.visual_analysis.notes.trim() : "";
  const seen = new Set<string>();
  const notes: string[] = [];

  if (rawNotes) {
    for (const part of rawNotes.split(";")) {
      const cleaned = part.trim();
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (seen.has(key) || normalizedPrimary.includes(key)) continue;
      seen.add(key);
      notes.push(cleaned);
    }
  }

  return {
    title: "Processamento parcial — confira o texto antes de prosseguir.",
    message: primaryMessage,
    notes,
    affectedPages,
  };
}

export interface ApiErrorDetail {
  detail: string;
  code: string;
  field?: string;
}

export class IrisApiError extends Error {
  public readonly code: string;
  public readonly field?: string;
  public readonly statusCode: number;

  constructor(message: string, code = "UNKNOWN_ERROR", statusCode = 400, field?: string) {
    super(message);
    this.name = "IrisApiError";
    this.code = code;
    this.statusCode = statusCode;
    this.field = field;
  }
}

const API_BASE_URL =
  typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_BASE_URL
    ? process.env.NEXT_PUBLIC_API_BASE_URL
    : "http://127.0.0.1:8000";

export const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".txt", ".png", ".jpg", ".jpeg"] as const;
export const IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg"] as const;
export const MIN_MATERIAL_CHARS = 50;
export const MAX_SAFE_CONTEXT_CHARS = 100_000;
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB (.txt, .docx)
export const MAX_OCR_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB (.pdf, .png, .jpg, .jpeg)

/**
 * Conta caracteres e palavras em tempo real no cliente (sem impor limite máximo fixo de palavras na UI).
 */
export function computeTextMetrics(text: string): {
  charCount: number;
  wordCount: number;
  estimatedTokens: number;
  meetsMinimum: boolean;
  exceedsSafeContext: boolean;
} {
  const cleaned = text.trim();
  const charCount = cleaned.length;
  const wordCount = cleaned.length === 0 ? 0 : cleaned.split(/\s+/).filter(Boolean).length;
  const estimatedTokens = charCount === 0 ? 0 : Math.max(1, Math.round(charCount / 4));

  return {
    charCount,
    wordCount,
    estimatedTokens,
    meetsMinimum: charCount >= MIN_MATERIAL_CHARS,
    exceedsSafeContext: charCount > MAX_SAFE_CONTEXT_CHARS,
  };
}

/**
 * Valida se o arquivo selecionado tem extensão suportada (.pdf, .docx, .txt, .png, .jpg, .jpeg).
 */
export function validateClientFileFormat(file: File): {
  valid: boolean;
  extension: string;
  errorMessage?: string;
  errorCode?: string;
} {
  const name = file.name || "";
  const dotIndex = name.lastIndexOf(".");
  const extension = dotIndex >= 0 ? name.slice(dotIndex).toLowerCase() : "";

  if (!ALLOWED_EXTENSIONS.includes(extension as (typeof ALLOWED_EXTENSIONS)[number])) {
    return {
      valid: false,
      extension: extension || "(sem extensão)",
      errorCode: "UNSUPPORTED_FORMAT",
      errorMessage: `Formato de arquivo '${extension || "desconhecido"}' não suportado. Os formatos aceitos pela plataforma são: ${ALLOWED_EXTENSIONS.join(", ")}.`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      extension,
      errorCode: "EMPTY_FILE",
      errorMessage: `O arquivo '${file.name}' está vazio (0 bytes). Selecione um documento com conteúdo textual válido.`,
    };
  }

  const maxBytes =
    extension === ".pdf" || IMAGE_EXTENSIONS.includes(extension as (typeof IMAGE_EXTENSIONS)[number])
      ? MAX_OCR_FILE_SIZE_BYTES
      : MAX_FILE_SIZE_BYTES;
  const maxMb = Math.round(maxBytes / (1024 * 1024));

  if (file.size > maxBytes) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      extension,
      errorCode: "FILE_TOO_LARGE",
      errorMessage: `O arquivo enviado (${sizeMb} MB) excede o limite técnico seguro de processamento em memória (${maxMb} MB).`,
    };
  }

  return { valid: true, extension };
}

/**
 * Extrai a mensagem de erro estruturada retornada pelo FastAPI (`HTTPException(detail={"detail", "code", "field"})`).
 */
async function parseErrorResponse(res: Response): Promise<IrisApiError> {
  try {
    const body = await res.json();
    const detailObj = body?.detail;
    if (typeof detailObj === "object" && detailObj !== null) {
      return new IrisApiError(
        detailObj.detail || "Não foi possível processar o material enviado.",
        detailObj.code || "VALIDATION_ERROR",
        res.status,
        detailObj.field
      );
    }
    if (typeof detailObj === "string") {
      return new IrisApiError(detailObj, "API_ERROR", res.status);
    }
  } catch {
    // Fallback se a resposta não for JSON
  }
  return new IrisApiError(
    `Erro de comunicação com o servidor (HTTP ${res.status}). Verifique se o backend FastAPI está em execução.`,
    "HTTP_ERROR",
    res.status
  );
}

/**
 * Envia um arquivo (.pdf, .docx, .txt) via multipart/form-data para `POST /api/v1/materials/upload`.
 */
export async function uploadMaterialFile(file: File): Promise<MaterialResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/api/v1/materials/upload`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return (await response.json()) as MaterialResponse;
}

/**
 * Envia texto colado/digitado diretamente para `POST /api/v1/materials/text`
 * para sanitização preventiva de PII e validação no backend.
 */
export async function submitMaterialText(text: string): Promise<MaterialResponse> {
  const response = await fetch(`${API_BASE_URL}/api/v1/materials/text`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text }),
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return (await response.json()) as MaterialResponse;
}

// ==============================================================================
// Organização Estrutural de Textos Corridos (História 1.1.4 / Issue #152)
// ==============================================================================

export type MaterialContentMode = "questions" | "prose";

export type StructuralNodeType =
  | "title"
  | "subtitle"
  | "section"
  | "subsection"
  | "paragraph"
  | "list"
  | "list_item"
  | "unclassified";

export interface StructuralNode {
  id: string;
  element_type: StructuralNodeType | string;
  content: string;
  order: number;
  level?: number | null;
  parent_id?: string | null;
  children: StructuralNode[];
  metadata?: Record<string, unknown>;
}

export interface ProseStructure {
  title: string | null;
  root_nodes: StructuralNode[];
  total_elements: number;
  max_depth: number;
}

export interface ProseStructureSummary {
  totalElements: number;
  maxDepth: number;
  titles: number;
  sections: number;
  paragraphs: number;
  lists: number;
  listItems: number;
  hasHierarchy: boolean;
}

const RE_EXPLICIT_QUESTION_LINE =
  /^\s*(?:quest[aã]o|exerc[ií]cio|atividade|item|pergunta)\s+\d{1,2}\b|^\s*q\.\s*\d{1,2}\b|(?:^|\b)quest[aã]o\s+\d{1,2}\s*[:.)\-–]/im;
const RE_NUMBERED_QUESTION_STEM =
  /^\s*\d{1,2}\s*[.)\-–]\s+(?:.*\?|(?:\*\*)?(?:leia|explique|calcule|assinale|determine|resolva|indique|compare|descreva|cite|qual|quais|como|por\s+que|responda|identifique|analise|classifique|justifique|relacione|interprete|infira|elabore|complete|marque)\b)/im;
const RE_MULTIPLE_CHOICE_OPTION = /^\s*\(?[a-eA-E][.)]\s+\S+/gm;

/**
 * Detecta deterministicamente se um texto pedagógico se comporta como lista de questões numeradas
 * ou texto corrido (artigo, apostila, texto de apoio com títulos/seções/parágrafos/listas).
 *
 * Mantém a distinção entre seções numeradas de texto corrido ("1. Introdução") e enunciados
 * de questões ("1. Leia o texto e explique...", "Questão 1: ...").
 */
export function detectMaterialContentMode(text: string): MaterialContentMode {
  const cleaned = (text || "").trim();
  if (!cleaned) return "questions";

  if (RE_EXPLICIT_QUESTION_LINE.test(cleaned)) {
    return "questions";
  }

  if (RE_NUMBERED_QUESTION_STEM.test(cleaned)) {
    return "questions";
  }

  const optionsMatches = cleaned.match(RE_MULTIPLE_CHOICE_OPTION) || [];
  if (optionsMatches.length >= 2) {
    return "questions";
  }

  return "prose";
}

/**
 * Resume os elementos estruturais identificados em uma árvore `ProseStructure`.
 */
export function summarizeProseStructure(structure: ProseStructure | null | undefined): ProseStructureSummary {
  const summary: ProseStructureSummary = {
    totalElements: structure?.total_elements ?? 0,
    maxDepth: structure?.max_depth ?? 0,
    titles: 0,
    sections: 0,
    paragraphs: 0,
    lists: 0,
    listItems: 0,
    hasHierarchy: false,
  };

  if (!structure || !Array.isArray(structure.root_nodes)) {
    return summary;
  }

  const visit = (nodes: StructuralNode[]) => {
    for (const node of nodes) {
      switch (node.element_type) {
        case "title":
        case "subtitle":
          summary.titles += 1;
          break;
        case "section":
        case "subsection":
          summary.sections += 1;
          break;
        case "paragraph":
          summary.paragraphs += 1;
          break;
        case "list":
          summary.lists += 1;
          break;
        case "list_item":
          summary.listItems += 1;
          break;
        default:
          break;
      }
      if (Array.isArray(node.children) && node.children.length > 0) {
        visit(node.children);
      }
    }
  };

  visit(structure.root_nodes);
  summary.hasHierarchy = summary.titles > 0 || summary.sections > 0 || summary.lists > 0 || summary.maxDepth > 1;
  return summary;
}

/**
 * Envia um texto corrido para `POST /api/v1/materials/organize-prose` para
 * sanitização preventiva de PII e organização hierárquica determinística (`ProseStructure`).
 */
export async function organizeProseMaterial(
  text: string,
  signal?: AbortSignal
): Promise<ProseStructure> {
  const response = await fetch(`${API_BASE_URL}/api/v1/materials/organize-prose`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text }),
    signal,
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const data = (await response.json()) as Partial<ProseStructure> | null;
  if (!data || !Array.isArray(data.root_nodes)) {
    throw new IrisApiError(
      "Resposta inválida ao organizar a estrutura do texto corrido.",
      "INVALID_PROSE_RESPONSE",
      response.status
    );
  }

  return {
    title: typeof data.title === "string" ? data.title : null,
    root_nodes: data.root_nodes,
    total_elements: typeof data.total_elements === "number" ? data.total_elements : data.root_nodes.length,
    max_depth: typeof data.max_depth === "number" ? data.max_depth : 1,
  };
}
