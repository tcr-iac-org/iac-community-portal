/**
 * Community Concerns Form validation, shared by the form (instant feedback)
 * and POST /api/concerns (the authority).
 */
import type { ConcernOptions } from "./data/schemas";

export type ConcernInput = {
  name: string;
  phone: string;
  email: string;
  area: string;
  topic: string;
  status: string;
  description: string;
};

export type ConcernField = keyof ConcernInput;
export type ConcernErrors = Partial<Record<ConcernField, string>>;

export const CONCERN_FIELDS: ConcernField[] = [
  "name",
  "phone",
  "email",
  "area",
  "topic",
  "status",
  "description",
];

export const MAX_DESCRIPTION = 1000;
export const MAX_ATTACHMENTS = 10;
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateConcern(input: ConcernInput, options: ConcernOptions): ConcernErrors {
  const errors: ConcernErrors = {};
  const v = (field: ConcernField) => input[field].trim();

  if (!v("name")) errors.name = "Please enter your name.";
  if (v("phone").replace(/\D/g, "").length < 10) {
    errors.phone = "Please enter a phone number with at least 10 digits.";
  }
  if (!EMAIL.test(v("email"))) errors.email = "Please enter a valid email address.";

  const topics = options.areas[v("area")];
  if (!topics) {
    errors.area = "Please choose an area of concern.";
  } else if (topics.length > 0 && !topics.includes(v("topic"))) {
    // Topic is required only when the selected area defines topics.
    errors.topic = "Please choose a specific topic.";
  }
  if (!options.statuses.includes(v("status"))) errors.status = "Please choose the current status.";
  if (!v("description")) errors.description = "Please describe the issue.";
  else if (v("description").length > MAX_DESCRIPTION) {
    errors.description = `Please keep the description under ${MAX_DESCRIPTION} characters.`;
  }
  return errors;
}

/** Whether a file matches an `accept` attribute like "image/*,.pdf". */
export function fileMatchesAccept(name: string, type: string, accept: string): boolean {
  const lower = name.toLowerCase();
  return accept.split(",").some((rule) => {
    const r = rule.trim().toLowerCase();
    if (r.startsWith(".")) return lower.endsWith(r);
    if (r.endsWith("/*")) return type.toLowerCase().startsWith(r.slice(0, -1));
    return type.toLowerCase() === r;
  });
}
