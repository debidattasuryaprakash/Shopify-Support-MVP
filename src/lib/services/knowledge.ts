import { OrganizationRole, ProcessingStatus } from "@prisma/client";

import { requireCurrentOrganization } from "@/lib/auth/organization";
import { demoState } from "@/lib/demo";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { enqueueJob } from "@/lib/queue";
import { queueNames } from "@/lib/queue-jobs";
import { processKnowledgeSource } from "@/lib/services/knowledge-ingestion";
import { toKnowledgeSourceType, toProcessingStatus } from "@/lib/knowledge/source-mapping";

export async function listKnowledgeSources(status?: "pending" | "processing" | "completed" | "failed") {
  if (env.DEMO_MODE) {
    return demoState.kbSources
      .filter((source) => (status ? source.processingStatus === toProcessingStatus(status) : true))
      .map((source) => ({
        ...source,
        _count: {
          chunks: source.chunks.length
        }
      }));
  }

  const { organization } = await requireCurrentOrganization();

  return prisma.knowledgeBaseSource.findMany({
    where: {
      organizationId: organization.id,
      ...(status ? { processingStatus: toProcessingStatus(status) } : {})
    },
    include: {
      _count: {
        select: {
          chunks: true
        }
      }
    },
    orderBy: {
      updatedAt: "desc"
    }
  });
}

export async function createKnowledgeSource(input: {
  title: string;
  type: "faq" | "text" | "pdf" | "txt" | "url";
  sourceUrl?: string;
  rawContent?: string;
  fileName?: string;
  mimeType?: string;
}) {
  if (env.DEMO_MODE) {
    return {
      id: `demo-source-${Date.now()}`,
      organizationId: demoState.organization.id,
      title: input.title,
      type: toKnowledgeSourceType(input.type),
      sourceUrl: input.sourceUrl ?? null,
      rawContent: input.rawContent ?? null,
      fileName: input.fileName ?? null,
      mimeType: input.mimeType ?? null,
      processingStatus: ProcessingStatus.PENDING,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }

  const { organization } = await requireCurrentOrganization(OrganizationRole.AGENT);

  if (input.type === "url" && !input.sourceUrl) {
    throw new AppError("URL sources require a source URL.", 400, "SOURCE_URL_REQUIRED");
  }

  if (input.type !== "url" && !input.rawContent) {
    throw new AppError("Text-based sources require content.", 400, "SOURCE_CONTENT_REQUIRED");
  }

  return prisma.knowledgeBaseSource.create({
    data: {
      organizationId: organization.id,
      title: input.title,
      type: toKnowledgeSourceType(input.type),
      sourceUrl: input.sourceUrl,
      rawContent: input.rawContent,
      fileName: input.fileName,
      mimeType: input.mimeType,
      processingStatus: ProcessingStatus.PENDING
    }
  });
}

export async function getKnowledgeSource(sourceId: string) {
  if (env.DEMO_MODE) {
    const source = demoState.kbSources.find((item) => item.id === sourceId);

    if (!source) {
      throw new AppError("Knowledge source not found.", 404, "SOURCE_NOT_FOUND");
    }

    return source;
  }

  const { organization } = await requireCurrentOrganization();

  const source = await prisma.knowledgeBaseSource.findFirst({
    where: {
      id: sourceId,
      organizationId: organization.id
    },
    include: {
      chunks: {
        orderBy: {
          createdAt: "asc"
        }
      }
    }
  });

  if (!source) {
    throw new AppError("Knowledge source not found.", 404, "SOURCE_NOT_FOUND");
  }

  return source;
}

export async function deleteKnowledgeSource(sourceId: string) {
  if (env.DEMO_MODE) {
    return { deleted: true };
  }

  const { organization } = await requireCurrentOrganization(OrganizationRole.AGENT);

  const existing = await prisma.knowledgeBaseSource.findFirst({
    where: {
      id: sourceId,
      organizationId: organization.id
    }
  });

  if (!existing) {
    throw new AppError("Knowledge source not found.", 404, "SOURCE_NOT_FOUND");
  }

  await prisma.knowledgeBaseSource.delete({
    where: {
      id: sourceId
    }
  });

  return { deleted: true };
}

export async function triggerKnowledgeSourceProcessing(sourceId: string) {
  if (env.DEMO_MODE) {
    return {
      queued: false,
      source: demoState.kbSources.find((item) => item.id === sourceId) ?? null
    };
  }

  const { organization } = await requireCurrentOrganization(OrganizationRole.AGENT);

  const queued = await enqueueJob(queueNames.knowledgeIngestion, "process-source", {
    organizationId: organization.id,
    sourceId
  }, `ingest:${organization.id}:${sourceId}`);

  if (queued) {
    return {
      queued: true
    };
  }

  const source = await processKnowledgeSource({
    organizationId: organization.id,
    sourceId
  });

  return {
    queued: false,
    source
  };
}
