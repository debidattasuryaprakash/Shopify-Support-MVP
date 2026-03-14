import { ProcessingStatus } from "@prisma/client";

import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { createEmbedding } from "@/lib/services/embeddings";

function chunkContent(content: string) {
  const normalized = content.replace(/\r/g, "").trim();
  const paragraphs = normalized.split(/\n{2,}/).map((item) => item.trim()).filter(Boolean);
  const sourceBlocks = paragraphs.length > 0 ? paragraphs : normalized.split(/(?<=[.!?])\s+/).filter(Boolean);

  return sourceBlocks.map((block, index) => ({
    content: block.slice(0, 1200),
    tokenCount: Math.ceil(block.split(/\s+/).length * 1.3),
    index
  }));
}

async function resolveSourceContent(source: { type: string; rawContent: string | null; sourceUrl: string | null; title: string }) {
  if (source.type === "URL") {
    if (!source.sourceUrl) {
      throw new AppError("URL sources require a source URL.", 400, "SOURCE_URL_REQUIRED");
    }

    return `Imported from ${source.sourceUrl}\n\nThis is placeholder URL ingestion content for ${source.title}. Replace this with live fetch and extraction in a later pass.`;
  }

  if (!source.rawContent) {
    throw new AppError("This source does not have any content to process.", 400, "SOURCE_CONTENT_REQUIRED");
  }

  return source.rawContent;
}

export async function processKnowledgeSource(input: { organizationId: string; sourceId: string }) {
  const source = await prisma.knowledgeBaseSource.findFirst({
    where: {
      id: input.sourceId,
      organizationId: input.organizationId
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
    const content = await resolveSourceContent(source);
    const chunks = chunkContent(content);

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
          rawContent: source.rawContent ?? content,
          lastProcessedAt: new Date(),
          errorMessage: null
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
