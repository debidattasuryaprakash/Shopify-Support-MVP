import { jsonOk, withRouteHandler } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

export async function GET() {
  return withRouteHandler(async () => {
    await prisma.$queryRaw`SELECT 1`;

    return jsonOk({
      status: "ok",
      timestamp: new Date().toISOString()
    });
  }, { route: "health" });
}
