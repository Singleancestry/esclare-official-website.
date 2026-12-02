import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { JsonLd } from "@/components/public/json-ld";
import { organizationSchema } from "@/lib/seo/organization-schema";
import { executePublicTool, homepageMarkdown, publicServerCard } from "@/lib/agents/public-content";
import { prefersMarkdown } from "@/lib/agents/negotiation";
import { POST } from "@/app/mcp/route";

describe("agent-readable public information", () => {
  it("renders valid schema in HTML without running scripts and escapes closing tags", () => {
    const html = renderToStaticMarkup(<JsonLd schema={organizationSchema} />);
    const text = new DOMParser()
      .parseFromString(html, "text/html")
      .querySelector('script[type="application/ld+json"]')?.textContent;
    expect(text).toBeTruthy();
    const schema = JSON.parse(text!);
    expect(
      schema["@graph"].some((n: Record<string, unknown>) => n["@type"] === "Organization"),
    ).toBe(true);
    const hostile = renderToStaticMarkup(
      <JsonLd schema={{ name: "</script><script>alert(1)</script>" }} />,
    );
    expect(hostile.match(/<script/g)).toHaveLength(1);
    expect(hostile).toContain("\\u003c");
  });

  it.each([
    [null, false],
    ["*/*", false],
    ["text/html", false],
    ["text/markdown", true],
    ["text/markdown;q=0", false],
    ["text/markdown;q=0.5,text/html;q=1", false],
    ["text/markdown;q=0.5,*/*;q=1", false],
    ["text/markdown;q=1,text/html;q=0.5", true],
  ])("negotiates %s correctly", (accept, expected) =>
    expect(prefersMarkdown(accept)).toBe(expected),
  );

  it("filters branch exclusions and rejects arbitrary personal or unknown input", () => {
    const result = executePublicTool("search_treatments", { query: "Fractional", branch: "daet" });
    expect(result).toMatchObject({ total: 0 });
    expect(() =>
      executePublicTool("search_treatments", { fullName: "Do not accept PII" }),
    ).toThrow();
    expect(() => executePublicTool("search_treatments", { limit: 1000 })).toThrow();
    expect(() => executePublicTool("delete_patient", {})).toThrow();
    expect(homepageMarkdown()).toContain("Appointments are requests");
    expect(publicServerCard().capabilities).toHaveProperty("tools");
  });
});

function rpc(body: unknown, origin?: string) {
  return POST(
    new Request("https://esclareph.com/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        ...(origin ? { Origin: origin } : {}),
      },
      body: JSON.stringify(body),
    }),
  );
}

describe("bounded public MCP transport", () => {
  it("ends a stalled request body instead of holding the function open", async () => {
    vi.useFakeTimers();
    try {
      const request = new Request("https://esclareph.com/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: new ReadableStream(),
        duplex: "half",
      } as RequestInit);
      const pending = POST(request);
      await vi.advanceTimersByTimeAsync(5000);
      expect((await pending).status).toBe(408);
    } finally {
      vi.useRealTimers();
    }
  });
  it("initializes, lists and executes genuine read-only tools", async () => {
    const init = await rpc({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-11-25" },
    });
    expect((await init.json()).result.serverInfo.name).toBe("esclare-public-information");
    const listed = await rpc({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    expect((await listed.json()).result.tools).toHaveLength(2);
    const call = await rpc({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "get_branch_details", arguments: { branch: "naga" } },
    });
    expect(JSON.parse((await call.json()).result.content[0].text).branches[0].code).toBe("naga");
  });

  it("rejects foreign origins, large payloads, batches, unknown methods and invalid arguments", async () => {
    expect(
      (await rpc({ jsonrpc: "2.0", id: 1, method: "tools/list" }, "https://attacker.example"))
        .status,
    ).toBe(403);
    expect((await rpc({ huge: "x".repeat(16385) })).status).toBe(413);
    expect((await rpc([{ jsonrpc: "2.0", id: 1, method: "tools/list" }])).status).toBe(400);
    expect(
      (await (await rpc({ jsonrpc: "2.0", id: 1, method: "patients/read" })).json()).error.code,
    ).toBe(-32601);
    const invalid = await rpc({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "search_treatments", arguments: { limit: 11 } },
    });
    expect((await invalid.json()).result.isError).toBe(true);
  });
});
