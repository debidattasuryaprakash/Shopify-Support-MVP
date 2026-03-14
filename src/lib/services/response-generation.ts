import OpenAI from "openai";

import { env } from "@/lib/env";
import { SupportAIResponse, supportAIResponseSchema } from "@/lib/validators/kb";

const SUPPORT_SYSTEM_PROMPT = `
You are Supportbase, an AI support agent for Shopify stores.

Rules:
- Answer only from the retrieved knowledge chunks provided to you.
- Never invent policy, refund, shipping, or order details.
- If the answer needs order-specific lookup or missing policy context, set shouldEscalate to true.
- Keep the answer concise, support-friendly, and specific about uncertainty.
- Return JSON only with: answer, confidenceScore, citedChunkIds, shouldEscalate, reasonCode.
`;

function buildFallbackResponse(params: {
  query: string;
  citedChunkIds: string[];
  contextText: string;
  threshold: number;
}): SupportAIResponse {
  const hasContext = params.citedChunkIds.length > 0;

  if (!hasContext) {
    return supportAIResponseSchema.parse({
      answer: "I don’t have enough verified store knowledge to answer that safely yet, so I’m routing this to a human teammate.",
      confidenceScore: 0.18,
      citedChunkIds: [],
      shouldEscalate: true,
      reasonCode: "INSUFFICIENT_CONTEXT"
    });
  }

  const confidenceScore = Math.max(0.45, Math.min(0.82, 0.52 + params.citedChunkIds.length * 0.08));
  const shouldEscalate = confidenceScore < params.threshold;

  return supportAIResponseSchema.parse({
    answer: `Based on the current support knowledge, here’s the safest verified guidance: ${params.contextText.slice(0, 320)}${params.contextText.length > 320 ? "..." : ""}`,
    confidenceScore,
    citedChunkIds: params.citedChunkIds,
    shouldEscalate,
    reasonCode: shouldEscalate ? "LOW_CONFIDENCE" : "SAFE_TO_SEND"
  });
}

export async function generateSupportResponse(input: {
  query: string;
  threshold: number;
  retrievedChunks: Array<{
    id: string;
    content: string;
    source: {
      title: string;
    };
  }>;
}) {
  const citedChunkIds = input.retrievedChunks.map((chunk) => chunk.id);
  const contextText = input.retrievedChunks
    .map((chunk, index) => `[${index + 1}] ${chunk.source.title}: ${chunk.content}`)
    .join("\n\n");

  if (!env.OPENAI_API_KEY) {
    return buildFallbackResponse({
      query: input.query,
      citedChunkIds,
      contextText,
      threshold: input.threshold
    });
  }

  const client = new OpenAI({
    apiKey: env.OPENAI_API_KEY
  });

  const completion = await client.responses.create({
    model: env.OPENAI_MODEL,
    input: [
      {
        role: "system",
        content: SUPPORT_SYSTEM_PROMPT
      },
      {
        role: "user",
        content: `Customer question:\n${input.query}\n\nRetrieved knowledge:\n${contextText || "No verified context found."}`
      }
    ],
    text: {
      format: {
        type: "json_schema",
        name: "support_response",
        strict: true,
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            answer: { type: "string" },
            confidenceScore: { type: "number" },
            citedChunkIds: { type: "array", items: { type: "string" } },
            shouldEscalate: { type: "boolean" },
            reasonCode: {
              type: "string",
              enum: ["INSUFFICIENT_CONTEXT", "LOW_CONFIDENCE", "ORDER_LOOKUP_REQUIRED", "POLICY_UNVERIFIED", "SAFE_TO_SEND"]
            }
          },
          required: ["answer", "confidenceScore", "citedChunkIds", "shouldEscalate", "reasonCode"]
        }
      }
    }
  });

  const output = completion.output_text;
  const parsed = supportAIResponseSchema.parse(JSON.parse(output));

  if (parsed.confidenceScore < input.threshold) {
    return {
      ...parsed,
      shouldEscalate: true,
      reasonCode: "LOW_CONFIDENCE" as const
    };
  }

  return parsed;
}
