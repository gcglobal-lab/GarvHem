import "server-only";
import { NextResponse } from "next/server";
import { AppError, toFailure } from "./errors";

/** Wraps a route handler so that errors become safe JSON with the right status. */
export function handler<A extends unknown[]>(
  name: string,
  fn: (req: Request, ...rest: A) => Promise<Response>,
) {
  return async (req: Request, ...rest: A): Promise<Response> => {
    try {
      return await fn(req, ...rest);
    } catch (error) {
      const { status, error: message, code, fieldErrors } = toFailure(error, name);
      return NextResponse.json(
        { ok: false, error: message, code, fieldErrors },
        { status, headers: { "Cache-Control": "no-store" } },
      );
    }
  };
}

export const json = (data: unknown, init?: ResponseInit) =>
  NextResponse.json(data, { ...init, headers: { "Cache-Control": "private, no-store", ...init?.headers } });

const tooLarge = () => new AppError("VALIDATION", "The request is too large.");

/** Reads at most `maxBytes`, whatever Content-Length claims, so an endless body cannot fill memory. */
async function readText(req: Request, maxBytes: number) {
  if (Number(req.headers.get("content-length")) > maxBytes) throw tooLarge();
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw tooLarge();
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export async function readJson(req: Request, maxBytes = 64_000): Promise<unknown> {
  const text = await readText(req, maxBytes);
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new AppError("VALIDATION", "Invalid request body.");
  }
}

/**
 * For multipart uploads, which must be read whole: refuses a body without a declared length (browsers
 * always send one) or above the limit, before any of it is read.
 */
export function assertBodySize(req: Request, maxBytes: number, message: string) {
  const length = Number(req.headers.get("content-length") ?? NaN);
  if (!Number.isFinite(length) || length <= 0) throw new AppError("VALIDATION", "Invalid request body.");
  if (length > maxBytes) throw new AppError("VALIDATION", message);
}
