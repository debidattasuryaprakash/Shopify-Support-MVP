import { createHash } from "node:crypto";

import { env } from "@/lib/env";

const VECTOR_SIZE = 24;

function normalizeText(text: string) {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

export async function createEmbedding(text: string) {
  const normalized = normalizeText(text);
  const digest = createHash("sha256").update(normalized).digest();
  const vector = Array.from({ length: VECTOR_SIZE }, (_, index) => Number(digest[index]) / 255);

  return {
    model: env.OPENAI_EMBEDDING_MODEL,
    vector
  };
}
