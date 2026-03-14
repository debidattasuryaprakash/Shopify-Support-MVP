import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";

import { logger } from "@/lib/logger";

export class AppError extends Error {
  statusCode: number;
  code: string;
  details?: unknown;

  constructor(message: string, statusCode = 500, code = "INTERNAL_ERROR", details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function jsonOk<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ ok: true, data }, init);
}

export function handleRouteError(error: unknown, context?: Record<string, unknown>) {
  if (error instanceof AppError) {
    logger.warn(error.message, { code: error.code, ...context, details: error.details });
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: error.code,
          message: error.message,
          details: error.details
        }
      },
      { status: error.statusCode }
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Request validation failed.",
          details: error.flatten()
        }
      },
      { status: 400 }
    );
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const message = error.code === "P2002" ? "A unique record already exists for this request." : "Database request failed.";
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: error.code,
          message
        }
      },
      { status: 409 }
    );
  }

  logger.error("Unhandled route error", { ...context, error: error instanceof Error ? error.message : String(error) });
  return NextResponse.json(
    {
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Something went wrong."
      }
    },
    { status: 500 }
  );
}

export async function withRouteHandler<T>(handler: () => Promise<T>, context?: Record<string, unknown>) {
  try {
    return await handler();
  } catch (error) {
    return handleRouteError(error, context);
  }
}
