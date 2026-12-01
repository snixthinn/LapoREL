import { NextResponse } from "next/server";
import { AppError } from "@/lib/errors";

type Handler<C> = (req: Request, ctx: C) => Promise<Response>;

/** Centralized error handling for API routes. */
export function route<C = unknown>(handler: Handler<C>): Handler<C> {
  return async (req, ctx) => {
    try {
      return await handler(req, ctx);
    } catch (err) {
      if (err instanceof AppError) {
        return NextResponse.json(
          { error: { code: err.code, message: err.message, fields: err.fields } },
          { status: err.status },
        );
      }
      console.error("Unhandled API error:", err);
      return NextResponse.json(
        { error: { code: "INTERNAL", message: "Terjadi kesalahan pada server." } },
        { status: 500 },
      );
    }
  };
}

export const ok = <T>(data: T, status = 200) => NextResponse.json(data, { status });
