"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import {
  CONCERN_FIELDS,
  MAX_DESCRIPTION,
  validateConcern,
  type ConcernErrors,
  type ConcernField,
  type ConcernInput,
} from "@/lib/concerns";
import type { ConcernOptions } from "@/lib/data/schemas";
import styles from "./concerns-form.module.css";

const empty = Object.fromEntries(CONCERN_FIELDS.map((f) => [f, ""])) as ConcernInput;

/**
 * Community Concerns Form. Validates as you submit, then posts to
 * /api/concerns (files included). Dropdown options come from
 * data/portal/concern_options.json.
 */
export function ConcernsForm({
  options,
  scid,
  onCancel,
}: {
  options: ConcernOptions;
  scid: string;
  onCancel: () => void;
}) {
  const [values, setValues] = useState<ConcernInput>(empty);
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<ConcernErrors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
  const [submitted, setSubmitted] = useState<ConcernInput | null>(null);

  const topics = values.area ? options.areas[values.area] : undefined;
  const set = (field: ConcernField, value: string) => {
    setValues((v) => ({ ...v, [field]: value, ...(field === "area" ? { topic: "" } : {}) }));
    setErrors((e) => ({
      ...e,
      [field]: undefined,
      ...(field === "area" ? { topic: undefined } : {}),
    }));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const found = validateConcern(values, options);
    setErrors(found);
    if (Object.keys(found).length) return;

    const body = new FormData();
    for (const f of CONCERN_FIELDS) body.set(f, values[f].trim());
    body.set("scid", scid);
    for (const file of files) body.append("files", file);

    setStatus("sending");
    try {
      const res = await fetch("/api/concerns", { method: "POST", body });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data.details && typeof data.details === "object") setErrors(data.details);
        throw new Error(data.error ?? res.statusText);
      }
      setSubmitted(values);
    } catch {
      setStatus("error");
      return;
    }
    setStatus("idle");
  }

  if (submitted) {
    return (
      <div className={styles.success} role="status">
        Thank you, {submitted.name}. Your concern regarding {submitted.area}
        {submitted.topic ? ` — ${submitted.topic}` : ""} has been recorded. A community coordinator
        will follow up at {submitted.email}.
      </div>
    );
  }

  const field = (name: ConcernField, label: string, control: ReactNode, full = false) => (
    <div
      className={[styles.field, full && styles.full, errors[name] && styles.invalid]
        .filter(Boolean)
        .join(" ")}
    >
      <label htmlFor={`cc-${name}`}>
        {label}
        <span className={styles.required}>*</span>
      </label>
      {control}
      {errors[name] && <span className={styles.error}>{errors[name]}</span>}
    </div>
  );
  const input = (name: ConcernField, type: string, props: Record<string, string> = {}) => (
    <input
      id={`cc-${name}`}
      className={styles.control}
      type={type}
      value={values[name]}
      onChange={(e) => set(name, e.target.value)}
      aria-invalid={!!errors[name]}
      {...props}
    />
  );

  return (
    <form className={styles.form} noValidate onSubmit={submit}>
      <fieldset className={styles.fieldset}>
        <legend>Contact</legend>
        <div className={styles.grid}>
          {field("name", "Name", input("name", "text", { autoComplete: "name" }))}
          {field(
            "phone",
            "Phone",
            input("phone", "tel", { autoComplete: "tel", placeholder: "(218) 555-0123" }),
          )}
          {field(
            "email",
            "Email",
            input("email", "email", { autoComplete: "email", placeholder: "you@example.com" }),
          )}
        </div>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend>Issue</legend>
        <div className={styles.grid}>
          {field(
            "area",
            "Area of Concern",
            <select
              id="cc-area"
              className={styles.control}
              value={values.area}
              onChange={(e) => set("area", e.target.value)}
            >
              <option value="">— Select an area —</option>
              {Object.keys(options.areas).map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>,
          )}
          {field(
            "topic",
            "Specific Topic",
            <select
              id="cc-topic"
              className={styles.control}
              value={values.topic}
              disabled={!topics?.length}
              onChange={(e) => set("topic", e.target.value)}
            >
              <option value="">
                {!values.area
                  ? "— Select an area first —"
                  : topics?.length
                    ? "— Select a topic —"
                    : "No specific topics — describe below"}
              </option>
              {topics?.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>,
          )}
          {field(
            "status",
            "Current Status",
            <select
              id="cc-status"
              className={styles.control}
              value={values.status}
              onChange={(e) => set("status", e.target.value)}
            >
              <option value="">— Select a status —</option>
              {options.statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>,
          )}
          {field(
            "description",
            "Describe Issue",
            <textarea
              id="cc-description"
              className={styles.control}
              maxLength={MAX_DESCRIPTION}
              placeholder="Briefly describe the issue, including location if relevant."
              value={values.description}
              onChange={(e) => set("description", e.target.value)}
            />,
            true,
          )}
          <div className={`${styles.field} ${styles.full}`}>
            <label htmlFor="cc-files">
              Attach Files <span className={styles.hint}>(optional — images or documents)</span>
            </label>
            <input
              id="cc-files"
              type="file"
              multiple
              accept={options.fileAccept}
              onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
            />
            {files.length > 0 && (
              <div className={styles.files}>Attached: {files.map((f) => f.name).join(", ")}</div>
            )}
          </div>
        </div>
      </fieldset>

      <div className={styles.actions}>
        {status === "error" && (
          <span className={styles.submitError} role="alert">
            Your concern could not be sent. Please check the form and try again.
          </span>
        )}
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="accent" type="submit" disabled={status === "sending"}>
          {status === "sending" ? "Submitting…" : "Submit Concern"}
        </Button>
      </div>
    </form>
  );
}
