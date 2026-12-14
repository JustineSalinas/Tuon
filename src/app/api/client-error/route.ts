import { NextResponse } from "next/server";

import { MAX_REPORT_BYTES, readClientError } from "@/lib/observability/client-error";
import { log } from "@/lib/observability/log";

/**
 * Receives errors that happened in the browser.
 *
 * Without this, a crash on a student's phone is invisible — the prefill bug
 * that broke every generation was only found by reading a local dev log.
 *
 * Unauthenticated on purpose: an error boundary often fires precisely when
 * auth is broken. That makes it abusable as a log-spam target, so the payload
 * is capped before it is parsed and nothing here touches the database.
 */
export async function POST(request: Request) {
  // Refuse on the declared size first, so a huge body is never read at all;
  // readClientError then enforces the same cap on what actually arrived.
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (!(declared > MAX_REPORT_BYTES)) {
    try {
      const report = readClientError(await request.text());
      if (report) {
        log.error({
          scope: "client",
          event: "unhandled_error",
          ...report,
          userAgent: request.headers.get("user-agent")?.slice(0, 200),
        });
      }
    } catch {
      // A body that cannot be read is not worth an error of its own.
    }
  }

  // Always 204: the client must not retry or surface a failure here.
  return new NextResponse(null, { status: 204 });
}
