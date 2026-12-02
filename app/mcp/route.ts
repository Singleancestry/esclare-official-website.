import { z } from "zod";
import {
  agentCapabilities,
  agentInstructions,
  agentServerInfo,
  agentTools,
} from "@/lib/agents/definitions";
import { executePublicTool, homepageMarkdown, publicServerCard } from "@/lib/agents/public-content";
import { siteUrl } from "@/lib/seo/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 10;
const versions = ["2025-11-25", "2025-06-18", "2025-03-26"];
const envelope = z
  .object({
    jsonrpc: z.literal("2.0"),
    id: z.union([z.string().max(200), z.number().finite(), z.null()]).optional(),
    method: z.string().max(100),
    params: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();
const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
function error(code: number, message: string, id: string | number | null = null, status = 200) {
  return Response.json({ jsonrpc: "2.0", id, error: { code, message } }, { status, headers });
}

export async function POST(request: Request) {
  // This endpoint has no credentials, database, upstream fetches or mutations.
  const origin = request.headers.get("origin");
  const requestUrl = new URL(request.url);
  let loopbackAlias = false;
  if (origin && ["localhost", "127.0.0.1", "[::1]"].includes(requestUrl.hostname)) {
    try {
      const originUrl = new URL(origin);
      loopbackAlias =
        ["localhost", "127.0.0.1", "[::1]"].includes(originUrl.hostname) &&
        originUrl.port === requestUrl.port &&
        originUrl.protocol === requestUrl.protocol;
    } catch {
      /* Invalid Origin values are rejected below. */
    }
  }
  if (
    origin &&
    !loopbackAlias &&
    origin !== requestUrl.origin &&
    origin !== new URL(siteUrl).origin
  )
    return error(-32600, "Origin is not allowed", null, 403);
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json"
  )
    return error(-32600, "Content-Type must be application/json", null, 415);
  const accept = request.headers.get("accept");
  if (accept && !accept.includes("application/json") && !accept.includes("*/*"))
    return error(-32600, "Accept must include application/json", null, 406);
  const version = request.headers.get("mcp-protocol-version");
  if (version && !versions.includes(version))
    return error(-32600, "Unsupported MCP protocol version", null, 400);
  const reader = request.body?.getReader();
  if (!reader) return error(-32700, "JSON body is required", null, 400);
  let bytes = 0;
  let timedOut = false;
  const deadline = setTimeout(() => {
    timedOut = true;
    void reader.cancel().catch(() => undefined);
  }, 5000);
  const chunks: Uint8Array[] = [];
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 16384) {
        await reader.cancel();
        return error(-32600, "Request exceeds 16 KiB", null, 413);
      }
      chunks.push(value);
    }
  } catch {
    return error(-32700, "Unable to read JSON body", null, timedOut ? 408 : 400);
  } finally {
    clearTimeout(deadline);
  }
  if (timedOut) return error(-32600, "Request body timed out", null, 408);
  const body = new Uint8Array(bytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.length;
  }
  let raw: unknown;
  try {
    raw = JSON.parse(new TextDecoder().decode(body));
  } catch {
    return error(-32700, "Invalid JSON", null, 400);
  }
  const parsed = envelope.safeParse(raw);
  if (!parsed.success) return error(-32600, "Invalid JSON-RPC request", null, 400);
  const { id, method, params = {} } = parsed.data;
  if (id === undefined) {
    return method === "notifications/initialized" || method === "notifications/cancelled"
      ? new Response(null, { status: 202, headers })
      : error(-32600, "Unsupported notification", null, 400);
  }
  let result: unknown;
  switch (method) {
    case "initialize":
      if (typeof params.protocolVersion !== "string")
        return error(-32602, "protocolVersion is required", id);
      result = {
        protocolVersion: versions.includes(params.protocolVersion)
          ? params.protocolVersion
          : versions[0],
        capabilities: agentCapabilities,
        serverInfo: agentServerInfo,
        instructions: agentInstructions,
      };
      break;
    case "ping":
      result = {};
      break;
    case "tools/list":
      result = { tools: agentTools };
      break;
    case "tools/call": {
      if (typeof params.name !== "string" || !agentTools.some((t) => t.name === params.name))
        return error(-32602, "Unknown tool", id);
      try {
        const data = executePublicTool(params.name, params.arguments ?? {});
        result = { content: [{ type: "text", text: JSON.stringify(data) }], isError: false };
      } catch {
        result = {
          content: [
            {
              type: "text",
              text: "Invalid tool arguments. Use the published input schema; do not submit personal information.",
            },
          ],
          isError: true,
        };
      }
      break;
    }
    case "resources/list":
      result = { resources: publicServerCard().resources };
      break;
    case "resources/read":
      if (params.uri === `${siteUrl}/home.md`)
        result = {
          contents: [{ uri: params.uri, mimeType: "text/markdown", text: homepageMarkdown() }],
        };
      else if (params.uri === "mcp://server-card.json")
        result = {
          contents: [
            {
              uri: params.uri,
              mimeType: "application/json",
              text: JSON.stringify(publicServerCard()),
            },
          ],
        };
      else return error(-32002, "Unknown resource", id);
      break;
    default:
      return error(-32601, "Method not found", id);
  }
  return Response.json({ jsonrpc: "2.0", id, result }, { headers });
}

// Stateless JSON responses; no server-initiated SSE stream or session deletion.
export function GET() {
  return new Response(null, { status: 405, headers: { ...headers, Allow: "POST" } });
}
export function DELETE() {
  return GET();
}
