import { ZodType } from "zod";

export async function parseJsonBody<T>(request: Request, schema: ZodType<T>) {
  const json = await request.json();
  return schema.parse(json);
}

export function parseSearchParams<T>(request: Request, schema: ZodType<T>) {
  const url = new URL(request.url);
  return schema.parse(Object.fromEntries(url.searchParams.entries()));
}
