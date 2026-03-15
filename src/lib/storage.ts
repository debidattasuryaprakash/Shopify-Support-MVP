import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";

const uploadsRoot = path.join(process.cwd(), ".uploads", "knowledge");

function getSourceDirectory(organizationId: string, sourceId: string) {
  return path.join(uploadsRoot, organizationId, sourceId);
}

export async function persistKnowledgeUpload(input: {
  organizationId: string;
  sourceId: string;
  fileName: string;
  bytes: Uint8Array;
}) {
  const directory = getSourceDirectory(input.organizationId, input.sourceId);
  await mkdir(directory, { recursive: true });

  const safeFileName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, "-");
  const filePath = path.join(directory, safeFileName);
  await writeFile(filePath, input.bytes);

  return filePath;
}

export async function readStoredKnowledgeUpload(storagePath: string) {
  return readFile(storagePath);
}

export async function removeStoredKnowledgeUpload(storagePath: string) {
  await unlink(storagePath).catch(() => undefined);
}

export function createContentHash(input: string | Uint8Array) {
  return createHash("sha256").update(input).digest("hex");
}
