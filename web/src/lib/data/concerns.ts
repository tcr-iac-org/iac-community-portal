import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ConcernInput } from "../concerns";

export type StoredConcern = ConcernInput & {
  id: string;
  scid: string | null;
  submittedAt: string;
  attachments: { name: string; storedAs: string; size: number; type: string }[];
};

/**
 * Where submitted concerns go. The default writes each submission (JSON plus
 * its attachments) to a folder on disk; a database-backed store only has to
 * implement this interface.
 */
export interface ConcernStore {
  save(input: ConcernInput & { scid: string | null }, files: File[]): Promise<StoredConcern>;
}

/** Set IAC_CONCERNS_DIR in production to a persistent folder outside the deploy directory. */
const concernsDir = () =>
  process.env.IAC_CONCERNS_DIR || path.resolve(/*turbopackIgnore: true*/ ".data/concerns");

const safeName = (name: string) => name.replace(/[^\w.-]+/g, "_").slice(0, 120);

export const fileConcernStore: ConcernStore = {
  async save(input, files) {
    const submittedAt = new Date().toISOString();
    const id = `${submittedAt.slice(0, 10)}-${randomUUID()}`;
    const dir = path.join(/*turbopackIgnore: true*/ concernsDir(), id);
    await mkdir(/*turbopackIgnore: true*/ dir, { recursive: true });

    const attachments = await Promise.all(
      files.map(async (file, i) => {
        const storedAs = `${i + 1}-${safeName(file.name)}`;
        const target = path.join(/*turbopackIgnore: true*/ dir, storedAs);
        await writeFile(/*turbopackIgnore: true*/ target, Buffer.from(await file.arrayBuffer()));
        return { name: file.name, storedAs, size: file.size, type: file.type };
      }),
    );

    const record: StoredConcern = { ...input, id, submittedAt, attachments };
    await writeFile(/*turbopackIgnore: true*/ path.join(dir, "submission.json"), JSON.stringify(record, null, 2));
    return record;
  },
};

export const concernStore: ConcernStore = fileConcernStore;
