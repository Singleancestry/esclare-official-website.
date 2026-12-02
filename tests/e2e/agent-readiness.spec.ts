import { expect, test } from "@playwright/test";

declare global {
  interface Window {
    esclareTestTools: Map<
      string,
      { execute: (input: object) => Promise<{ content: { text: string }[] }> }
    >;
  }
}

test("initial HTML contains complete business data and discovery links", async ({ request }) => {
  const response = await request.get("/", { headers: { Accept: "text/html" } });
  const html = await response.text();
  const scripts = [
    ...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g),
  ];
  expect(scripts.length).toBeGreaterThan(0);
  const nodes = scripts.flatMap((s) => JSON.parse(s[1])["@graph"] ?? []);
  expect(nodes.find((n) => n["@type"] === "Organization").sameAs.length).toBeGreaterThan(0);
  expect(nodes.some((n) => Array.isArray(n["@type"]) && n["@type"].includes("LocalBusiness"))).toBe(
    true,
  );
  expect(response.headers().link).toContain("/llms.txt");
});

test("HTML and Markdown negotiation keep their content types across requests", async ({
  request,
}) => {
  for (const accept of [
    "text/html",
    "text/markdown",
    "text/html",
    "text/markdown;q=0",
    "text/markdown",
  ]) {
    const response = await request.get("/", { headers: { Accept: accept } });
    const markdown = accept === "text/markdown";
    expect(response.headers()["content-type"]).toContain(markdown ? "text/markdown" : "text/html");
    expect(response.headers()["cache-control"]).toContain("no-store");
    if (markdown) {
      expect(await response.text()).toContain("# Esclare");
      expect(
        response
          .headers()
          .vary.toLowerCase()
          .split(",")
          .map((value) => value.trim()),
      ).toContain("accept");
    }
  }
});

test("discovery policy and MCP endpoint are consistent", async ({ request }) => {
  const missing = await request.get("/missing-agent-readiness-page", {
    headers: { Accept: "text/markdown" },
  });
  expect(missing.status()).toBe(404);
  expect(missing.headers()["content-type"]).toContain("text/markdown");
  expect(await missing.text()).toContain("/llms.txt");
  const robots = await request.get("/robots.txt");
  if (process.env.VERCEL_ENV !== "preview")
    expect(await robots.text()).toContain("Content-Signal: search=yes, ai-input=yes, ai-train=no");
  const card = await (await request.get("/.well-known/mcp/server-card.json")).json();
  expect(card.transport.endpoint).toMatch(/\/mcp$/);
  const initialized = await request.post("/mcp", {
    data: {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-11-25" },
    },
  });
  expect((await initialized.json()).result.capabilities).toEqual(card.capabilities);
  const tools = await request.post("/mcp", {
    data: { jsonrpc: "2.0", id: 2, method: "tools/list" },
  });
  expect((await tools.json()).result.tools.map((t: { name: string }) => t.name)).toEqual(
    card.tools.map((t: { name: string }) => t.name),
  );
});

test("WebMCP registers on load and runs the same public lookup", async ({ page }) => {
  await page.addInitScript(() => {
    const tools = new Map<string, { execute: (input: object) => Promise<unknown> }>();
    Object.defineProperty(navigator, "modelContext", {
      configurable: true,
      value: {
        registerTool: (tool: { name: string; execute: (input: object) => Promise<unknown> }) =>
          tools.set(tool.name, tool),
        unregisterTool: (name: string) => tools.delete(name),
      },
    });
    Object.defineProperty(window, "esclareTestTools", { value: tools });
  });
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => window.esclareTestTools.size)).toBe(2);
  const result = await page.evaluate(async () => {
    const tools = window.esclareTestTools;
    return JSON.parse(
      (await tools.get("get_branch_details")!.execute({ branch: "daet" })).content[0].text,
    );
  });
  expect(result.branches[0].code).toBe("daet");
});
