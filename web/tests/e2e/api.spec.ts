import { expect, test } from "@playwright/test";

test.describe("API", () => {
  test("service centers", async ({ request }) => {
    const list = await (await request.get("/api/service-centers")).json();
    expect(list).toHaveLength(71);
    const brainerd = await (await request.get("/api/service-centers/9")).json();
    expect(brainerd).toMatchObject({ scid: "9", name: "Brainerd Service Center" });
    expect(brainerd.viability.final).toBe("7.74");
    expect((await request.get("/api/service-centers/nope")).status()).toBe(404);
  });

  test("communities", async ({ request }) => {
    const nisswa = await (await request.get("/api/communities/56468")).json();
    expect(nisswa).toMatchObject({ town: "Nisswa", scid: "9" });
    expect((await request.get("/api/communities/00000")).status()).toBe(404);
  });

  test("town search", async ({ request }) => {
    const single = await (await request.get("/api/towns/search?q=Brainerd, MN")).json();
    expect(single).toMatchObject({ type: "single", target: { scid: "9", zip: "56401" } });
    const many = await (await request.get("/api/towns/search?q=washington")).json();
    expect(many.type).toBe("ambiguous");
    expect((await request.get("/api/towns/search")).status()).toBe(400);
  });

  test("lens, suggestions, businesses, boundaries", async ({ request }) => {
    expect(await (await request.get("/api/towns/lens?q=56401")).json()).toEqual({
      scid: "9",
      zip: "56401",
    });
    const suggestions = await (await request.get("/api/cities/suggest?q=brainerd")).json();
    expect(suggestions[0]).toMatchObject({ city: "Brainerd", hasPortal: true });
    const businesses = await (
      await request.get("/api/businesses?category=Hardware Retailers&scid=9")
    ).json();
    expect(businesses).toHaveLength(25);
    const boundaries = await (await request.get("/api/boundaries")).json();
    expect(Object.keys(boundaries.iacs).length).toBeGreaterThan(10);
  });

  test("concern submission validates and stores", async ({ request }) => {
    const bad = await request.post("/api/concerns", { multipart: { name: "" } });
    expect(bad.status()).toBe(400);
    expect((await bad.json()).details).toHaveProperty("email");

    const ok = await request.post("/api/concerns", {
      multipart: {
        name: "E2E Test",
        phone: "218-555-0100",
        email: "e2e@example.com",
        area: "Infrastructure",
        topic: "Water",
        status: "New",
        description: "Automated test submission.",
        scid: "9",
        files: { name: "note.txt", mimeType: "text/plain", buffer: Buffer.from("hello") },
      },
    });
    expect(ok.status()).toBe(201);
    expect((await ok.json()).id).toMatch(/^\d{4}-\d{2}-\d{2}-/);

    const exe = await request.post("/api/concerns", {
      multipart: {
        name: "E2E Test",
        phone: "218-555-0100",
        email: "e2e@example.com",
        area: "Infrastructure",
        topic: "Water",
        status: "New",
        description: "Bad attachment.",
        files: {
          name: "virus.exe",
          mimeType: "application/x-msdownload",
          buffer: Buffer.from("x"),
        },
      },
    });
    expect(exe.status()).toBe(400);
  });
});

test.describe("legacy URLs redirect", () => {
  for (const [from, to] of [
    ["/portal.html?scid=9&zip=56401", "/service-centers/9?zip=56401"],
    ["/iac_map.html?view=map", "/map?view=map"],
    [
      "/files/neighborhood-map.html?scid=9&zip=56401&view=neighborhood",
      "/service-centers/9/map?zip=56401&view=neighborhood",
    ],
    [
      "/doc-viewer.html?path=files/IAC-Governance-Concept.docx&title=Governance",
      "/docs/governance",
    ],
    ["/community-profile.html?scid=all", "/service-centers"],
  ]) {
    test(from, async ({ request }) => {
      const res = await request.get(from, { maxRedirects: 0 });
      expect(res.status()).toBe(308);
      expect(
        new URL(res.headers().location, "http://x").pathname +
          new URL(res.headers().location, "http://x").search,
      ).toBe(to);
    });
  }
});
