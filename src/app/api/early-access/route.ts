import { Prisma } from "@prisma/client";

import { AppError, jsonOk, withRouteHandler } from "@/lib/errors";
import { parseJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { earlyAccessLeadSchema } from "@/lib/validators/early-access";

export async function POST(request: Request) {
  return withRouteHandler(async () => {
    const payload = await parseJsonBody(request, earlyAccessLeadSchema);

    try {
      await prisma.earlyAccessLead.create({
        data: payload
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new AppError("This store is already on the early-access list.", 409, "EARLY_ACCESS_DUPLICATE");
      }

      throw error;
    }

    return jsonOk({
      message: "You’re on the list. We’ll reach out when your onboarding window opens."
    });
  }, { route: "early-access" });
}
