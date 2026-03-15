import { Prisma, ProcessingStatus, type KnowledgeBaseSource } from "@prisma/client";
import * as cheerio from "cheerio";
import pdfParse from "pdf-parse";

import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { createEmbedding } from "@/lib/services/embeddings";
import { createContentHash, readStoredKnowledgeUpload } from "@/lib/storage";

const MAX_FETCH_BYTES = 1_000_000;
const FETCH_TIMEOUT_MS = 8_000;
const MAX_CHUNK_CHARS = 900;
const CHUNK_OVERLAP_CHARS = 160;

type ResolvedSourceContent = {
  content: string;
  contentHash: string;
  metadata?: Record<string, unknown>;
};

function mergeSourceMetadata(existing: KnowledgeBaseSource["metadata"], next?: Record<string, unknown>): Prisma.InputJsonValue {
  return {
    ...((existing ?? {}) as Record<string, unknown>),
    ...(next ?? {})
  } as Prisma.InputJsonValue;
}

function normalizeWhitespace(content: string) {
  return content
    .replace(/\r/g, "")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function chunkContent(content: string) {
  const normalized = normalizeWhitespace(content);

  if (!normalized) {
    return [];
  }

  const paragraphs = normalized
    .split(/\n{2,}/)
    .map((item) => item.trim())
    .filter(Boolean);

  const chunks: Array<{ content: string; tokenCount: number; index: number }> = [];
  let currentChunk = "";

  const flushChunk = () => {
    const trimmed = currentChunk.trim();

    if (!trimmed) {
      return;
    }

    chunks.push({
      content: trimmed,
      tokenCount: Math.ceil(trimmed.split(/\s+/).length * 1.35),
      index: chunks.length
    });
  };

  for (const paragraph of paragraphs.length ? paragraphs : [normalized]) {
    const candidate = currentChunk ? `${currentChunk}\n\n${paragraph}` : paragraph;

    if (candidate.length <= MAX_CHUNK_CHARS) {
      currentChunk = candidate;
      continue;
    }

    if (currentChunk) {
      flushChunk();
      currentChunk = currentChunk.slice(-CHUNK_OVERLAP_CHARS);
    }

    if (paragraph.length <= MAX_CHUNK_CHARS) {
      currentChunk = currentChunk ? `${currentChunk}\n\n${paragraph}` : paragraph;
      continue;
    }

    const sentences = paragraph.split(/(?<=[.!?])\s+/).filter(Boolean);

    for (const sentence of sentences) {
      const sentenceCandidate = currentChunk ? `${currentChunk} ${sentence}` : sentence;

      if (sentenceCandidate.length <= MAX_CHUNK_CHARS) {
        currentChunk = sentenceCandidate;
        continue;
      }

      flushChunk();
      currentChunk = sentence.slice(0, MAX_CHUNK_CHARS);
    }
  }

  flushChunk();

  return chunks;
}

async function fetchUrlContent(source: KnowledgeBaseSource) {
  if (!source.sourceUrl) {
    throw new AppError("URL sources require a source URL.", 400, "SOURCE_URL_REQUIRED");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(source.sourceUrl, {
      method: "GET",
      headers: {
        "User-Agent": "SupportbaseKnowledgeBot/1.0",
        Accept: "text/html,application/xhtml+xml,text/plain"
      },
      signal: controller.signal,
      cache: "no-store",
      redirect: "follow"
    });

    if (!response.ok) {
      throw new AppError("Failed to fetch URL content.", 502, "URL_FETCH_FAILED", { status: response.status });
    }

    const contentLength = Number(response.headers.get("content-length") ?? "0");

    if (contentLength > MAX_FETCH_BYTES) {
      throw new AppError("The URL content is too large to ingest.", 413, "URL_CONTENT_TOO_LARGE");
    }

    const html = await response.text();

    if (Buffer.byteLength(html, "utf8") > MAX_FETCH_BYTES) {
      throw new AppError("The URL content is too large to ingest.", 413, "URL_CONTENT_TOO_LARGE");
    }

    const $ = cheerio.load(html);
    $("script, style, noscript, svg, iframe").remove();

    const title = $("title").first().text().trim();
    const bodyText = $("main").text() || $("article").text() || $("body").text();
    const content = normalizeWhitespace(bodyText);

    if (!content) {
      throw new AppError("The URL did not contain extractable text content.", 422, "URL_CONTENT_EMPTY");
    }

    return {
      content,
      contentHash: createContentHash(content),
      metadata: {
        fetchedTitle: title || source.title,
        fetchedFrom: source.sourceUrl,
        contentType: response.headers.get("content-type")
      }
    } satisfies ResolvedSourceContent;
  } finally {
    clearTimeout(timeout);
  }
}

async function extractPdfContent(source: KnowledgeBaseSource) {
  if (!source.storagePath) {
    throw new AppError("PDF sources require an uploaded file.", 400, "PDF_UPLOAD_REQUIRED");
  }

  const fileBuffer = await readStoredKnowledgeUpload(source.storagePath);
  const parsed = await pdfParse(fileBuffer);
  const content = normalizeWhitespace(parsed.text);

  if (!content) {
    throw new AppError("The PDF did not contain extractable text.", 422, "PDF_CONTENT_EMPTY");
  }

  return {
    content,
    contentHash: createContentHash(fileBuffer),
    metadata: {
      pageCount: parsed.numpages,
      info: parsed.info ?? null
    }
  } satisfies ResolvedSourceContent;
}

async function extractStoredTextContent(source: KnowledgeBaseSource) {
  if (!source.storagePath) {
    throw new AppError("This source requires an uploaded text file.", 400, "TEXT_UPLOAD_REQUIRED");
  }

  const fileBuffer = await readStoredKnowledgeUpload(source.storagePath);
  const content = normalizeWhitespace(fileBuffer.toString("utf8"));

  if (!content) {
    throw new AppError("The uploaded text file did not contain readable content.", 422, "TEXT_CONTENT_EMPTY");
  }

  return {
    content,
    contentHash: createContentHash(fileBuffer),
    metadata: {
      extractedFromFile: source.fileName ?? source.storagePath
    }
  } satisfies ResolvedSourceContent;
}

async function resolveSourceContent(source: KnowledgeBaseSource) {
  if (source.type === "URL") {
    return fetchUrlContent(source);
  }

  if (source.type === "PDF") {
    return extractPdfContent(source);
  }

  if (source.type === "TXT" && source.storagePath) {
    return extractStoredTextContent(source);
  }

  if ((source.type === "TEXT" || source.type === "FAQ") && source.storagePath) {
    return extractStoredTextContent(source);
  }

  if (!source.rawContent) {
    throw new AppError("This source does not have any content to process.", 400, "SOURCE_CONTENT_REQUIRED");
  }

  const content = normalizeWhitespace(source.rawContent);

  return {
    content,
    contentHash: createContentHash(content),
    metadata: undefined
  } satisfies ResolvedSourceContent;
}

export async function processKnowledgeSource(input: { organizationId: string; sourceId: string }) {
  const source = await prisma.knowledgeBaseSource.findFirst({
    where: {
      id: input.sourceId,
      organizationId: input.organizationId
    },
    include: {
      chunks: {
        select: {
          id: true
        }
      }
    }
  });

  if (!source) {
    throw new AppError("Knowledge source not found.", 404, "SOURCE_NOT_FOUND");
  }

  await prisma.knowledgeBaseSource.update({
    where: { id: source.id },
    data: {
      processingStatus: ProcessingStatus.PROCESSING,
      errorMessage: null
    }
  });

  try {
    const resolved = await resolveSourceContent(source);
    const chunks = chunkContent(resolved.content);

    if (!chunks.length) {
      throw new AppError("The source did not produce any valid chunks.", 422, "SOURCE_CHUNKING_EMPTY");
    }

    const shouldReuseExistingChunks = source.contentHash === resolved.contentHash && source.chunks.length > 0;

    if (shouldReuseExistingChunks) {
      await prisma.knowledgeBaseSource.update({
        where: { id: source.id },
        data: {
          processingStatus: ProcessingStatus.COMPLETED,
          rawContent: source.rawContent ?? resolved.content,
          contentHash: resolved.contentHash,
          lastProcessedAt: new Date(),
          errorMessage: null,
          metadata: mergeSourceMetadata(source.metadata, {
            ...(resolved.metadata ?? {}),
            reusedExistingChunks: true
          })
        }
      });

      return prisma.knowledgeBaseSource.findUniqueOrThrow({
        where: {
          id: source.id
        },
        include: {
          chunks: true
        }
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.knowledgeChunk.deleteMany({
        where: {
          sourceId: source.id,
          organizationId: input.organizationId
        }
      });

      for (const chunk of chunks) {
        const embedding = await createEmbedding(chunk.content);

        await tx.knowledgeChunk.create({
          data: {
            organizationId: input.organizationId,
            sourceId: source.id,
            content: chunk.content,
            tokenCount: chunk.tokenCount,
            embeddingModel: embedding.model,
            embedding: embedding.vector,
            metadata: {
              chunkIndex: chunk.index
            }
          }
        });
      }

      await tx.knowledgeBaseSource.update({
        where: { id: source.id },
        data: {
          processingStatus: ProcessingStatus.COMPLETED,
          rawContent: source.type === "URL" || source.type === "PDF" ? resolved.content : source.rawContent ?? resolved.content,
          contentHash: resolved.contentHash,
          lastProcessedAt: new Date(),
          errorMessage: null,
          metadata: mergeSourceMetadata(source.metadata, {
            ...(resolved.metadata ?? {}),
            chunkCount: chunks.length
          })
        }
      });
    });

    return prisma.knowledgeBaseSource.findUniqueOrThrow({
      where: {
        id: source.id
      },
      include: {
        chunks: true
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Source processing failed.";

    await prisma.knowledgeBaseSource.update({
      where: { id: source.id },
      data: {
        processingStatus: ProcessingStatus.FAILED,
        errorMessage: message
      }
    });

    throw error;
  }
}
