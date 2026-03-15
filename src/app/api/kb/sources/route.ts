import { parseJsonBody, parseSearchParams } from "@/lib/http";
import { jsonOk, withRouteHandler } from "@/lib/errors";
import { createSourceSchema, listSourcesQuerySchema } from "@/lib/validators/kb";
import { createKnowledgeSource, listKnowledgeSources } from "@/lib/services/knowledge";

export async function GET(request: Request) {
  return withRouteHandler(async () => {
    const query = parseSearchParams(request, listSourcesQuerySchema);
    const sources = await listKnowledgeSources(query.status);
    return jsonOk(sources);
  }, { route: "kb-sources-list" });
}

export async function POST(request: Request) {
  return withRouteHandler(async () => {
    const contentType = request.headers.get("content-type") ?? "";
    const payload = contentType.includes("multipart/form-data")
      ? createSourceSchema.parse(await (async () => {
          const formData = await request.formData();
          const file = formData.get("file");
          const fileValue = file instanceof File && file.size > 0 ? file : null;

          return {
            title: formData.get("title"),
            type: formData.get("type"),
            sourceUrl: formData.get("sourceUrl") || undefined,
            rawContent: formData.get("rawContent") || undefined,
            fileName: fileValue?.name,
            mimeType: fileValue?.type || undefined,
            uploadBytes: fileValue ? new Uint8Array(await fileValue.arrayBuffer()) : undefined
          };
        })())
      : await parseJsonBody(request, createSourceSchema);

    const source = await createKnowledgeSource(payload);
    return jsonOk(source, { status: 201 });
  }, { route: "kb-sources-create" });
}
