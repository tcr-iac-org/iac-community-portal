import { describe, expect, it } from "vitest";
import { fileMatchesAccept, validateConcern, type ConcernInput } from "./concerns";

const options = {
  areas: { Infrastructure: ["Water", "Sewer"], Other: [] },
  statuses: ["New", "Existing"],
  fileAccept: "image/*,.pdf,.docx",
};

const valid: ConcernInput = {
  name: "Pat Smith",
  phone: "(218) 555-0123",
  email: "pat@example.com",
  area: "Infrastructure",
  topic: "Water",
  status: "New",
  description: "Water main leak on 5th Street.",
};

describe("validateConcern", () => {
  it("accepts a complete submission", () => {
    expect(validateConcern(valid, options)).toEqual({});
  });
  it("flags every missing or malformed field", () => {
    const errors = validateConcern(
      {
        name: " ",
        phone: "555-0123",
        email: "nope",
        area: "",
        topic: "",
        status: "Maybe",
        description: "",
      },
      options,
    );
    expect(Object.keys(errors).sort()).toEqual([
      "area",
      "description",
      "email",
      "name",
      "phone",
      "status",
    ]);
  });
  it("requires a topic only when the area defines topics", () => {
    expect(validateConcern({ ...valid, topic: "" }, options)).toHaveProperty("topic");
    expect(validateConcern({ ...valid, topic: "Bridge" }, options)).toHaveProperty("topic");
    expect(validateConcern({ ...valid, area: "Other", topic: "" }, options)).toEqual({});
  });
  it("limits the description length", () => {
    expect(validateConcern({ ...valid, description: "x".repeat(1001) }, options)).toHaveProperty(
      "description",
    );
  });
});

describe("fileMatchesAccept", () => {
  it("matches extensions and MIME wildcards", () => {
    expect(fileMatchesAccept("photo.JPG", "image/jpeg", options.fileAccept)).toBe(true);
    expect(fileMatchesAccept("report.pdf", "application/pdf", options.fileAccept)).toBe(true);
    expect(fileMatchesAccept("script.exe", "application/x-msdownload", options.fileAccept)).toBe(
      false,
    );
  });
});
