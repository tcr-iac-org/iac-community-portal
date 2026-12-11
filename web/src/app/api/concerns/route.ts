import {
  CONCERN_FIELDS,
  MAX_ATTACHMENT_BYTES,
  MAX_ATTACHMENTS,
  fileMatchesAccept,
  validateConcern,
  type ConcernInput,
} from "@/lib/concerns";
import { concernStore } from "@/lib/data/concerns";
import { getConcernOptions } from "@/lib/data/portal";
import { badRequest, json } from "../_lib";

/**
 * POST /api/concerns — submits a Community Concerns Form (multipart/form-data
 * with the form fields, optional `scid` and up to 10 `files`).
 */
export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return badRequest("Expected multipart/form-data");
  }

  const input = Object.fromEntries(
    CONCERN_FIELDS.map((f) => [f, String(form.get(f) ?? "").trim()]),
  ) as ConcernInput;
  const options = await getConcernOptions();
  const errors = validateConcern(input, options);
  if (Object.keys(errors).length) return badRequest("Invalid submission", errors);

  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > MAX_ATTACHMENTS) {
    return badRequest(`Attach at most ${MAX_ATTACHMENTS} files`);
  }
  const rejected = files.find(
    (f) => f.size > MAX_ATTACHMENT_BYTES || !fileMatchesAccept(f.name, f.type, options.fileAccept),
  );
  if (rejected) return badRequest(`File not accepted: ${rejected.name}`);

  const scid = String(form.get("scid") ?? "").trim() || null;
  const saved = await concernStore.save({ ...input, scid }, files);
  return json({ id: saved.id, submittedAt: saved.submittedAt }, { status: 201 });
}
