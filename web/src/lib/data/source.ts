import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { z } from "zod";

/**
 * The JSON-file data source. Every dataset is read, validated against its
 * schema once per server process, and memoized.
 *
 * To move to a real database, replace the loaders in the sibling modules
 * (service-centers.ts, communities.ts, …) with queries; their exported async
 * functions are the contract pages and API routes rely on.
 */

const cache = new Map<string, Promise<unknown>>();

export function loadJson<S extends z.ZodType>(file: string, schema: S): Promise<z.output<S>> {
  let pending = cache.get(file) as Promise<z.output<S>> | undefined;
  if (!pending) {
    // Statically scoped to data/ so the build traces (and bundles) only that folder.
    pending = readFile(path.join(process.cwd(), "data", file), "utf8").then((text) => {
      const parsed = schema.safeParse(stripComments(JSON.parse(text)));
      if (!parsed.success) {
        throw new Error(`Invalid data in ${file}: ${parsed.error.message}`);
      }
      return parsed.data;
    });
    // Don't cache failures, so a fixed file is picked up on the next request.
    pending.catch(() => cache.delete(file));
    cache.set(file, pending);
  }
  return pending;
}

/** Hand-edited data files may carry a top-level "_comment" for maintainers. */
function stripComments(value: unknown): unknown {
  if (value && typeof value === "object" && !Array.isArray(value) && "_comment" in value) {
    const { _comment: _, ...rest } = value as Record<string, unknown>;
    return rest;
  }
  return value;
}
