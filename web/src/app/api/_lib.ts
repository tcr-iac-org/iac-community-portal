/** Shared helpers for API route handlers. */
export const json = (body: unknown, init?: ResponseInit) => Response.json(body, init);

export const notFound = (message: string) => json({ error: message }, { status: 404 });

export const badRequest = (message: string, details?: unknown) =>
  json({ error: message, details }, { status: 400 });

/** Reads a required, trimmed query-string parameter. */
export function queryParam(request: Request, name: string): string {
  return (new URL(request.url).searchParams.get(name) ?? "").trim();
}
