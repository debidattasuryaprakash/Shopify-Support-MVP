import { prisma } from "@/lib/prisma";
import { createEmbedding } from "@/lib/services/embeddings";

function cosineSimilarity(a: number[], b: number[]) {
  const dot = a.reduce((sum, value, index) => sum + value * (b[index] ?? 0), 0);
  const aMagnitude = Math.sqrt(a.reduce((sum, value) => sum + value * value, 0));
  const bMagnitude = Math.sqrt(b.reduce((sum, value) => sum + value * value, 0));

  if (!aMagnitude || !bMagnitude) {
    return 0;
  }

  return dot / (aMagnitude * bMagnitude);
}

function keywordOverlap(query: string, content: string) {
  const queryTerms = new Set(query.toLowerCase().split(/\W+/).filter(Boolean));
  const contentTerms = new Set(content.toLowerCase().split(/\W+/).filter(Boolean));
  let matches = 0;

  queryTerms.forEach((term) => {
    if (contentTerms.has(term)) {
      matches += 1;
    }
  });

  return queryTerms.size ? matches / queryTerms.size : 0;
}

export async function retrieveRelevantChunks(input: { organizationId: string; query: string; limit?: number }) {
  const limit = input.limit ?? 6;
  const queryEmbedding = await createEmbedding(input.query);

  const chunks = await prisma.knowledgeChunk.findMany({
    where: {
      organizationId: input.organizationId
    },
    include: {
      source: true
    },
    take: 50,
    orderBy: {
      updatedAt: "desc"
    }
  });

  const ranked = chunks
    .map((chunk) => {
      const chunkVector = Array.isArray(chunk.embedding) ? (chunk.embedding as number[]) : [];
      const similarity = chunkVector.length ? cosineSimilarity(queryEmbedding.vector, chunkVector) : 0;
      const overlap = keywordOverlap(input.query, chunk.content);
      const score = similarity * 0.6 + overlap * 0.4;

      return {
        ...chunk,
        score
      };
    })
    .filter((chunk) => chunk.score > 0.08)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return ranked;
}
