"use client";

import { useEffect } from "react";
import { agentTools } from "@/lib/agents/definitions";

type ModelContext = {
  registerTool(tool: {
    name: string;
    description: string;
    inputSchema: object;
    annotations?: object;
    execute: (input: Record<string, unknown>) => Promise<unknown>;
  }): void;
  unregisterTool?(name: string): void;
};

export function PublicAgentTools() {
  useEffect(() => {
    const context = (navigator as Navigator & { modelContext?: ModelContext }).modelContext;
    if (!context?.registerTool) return;
    const registered: string[] = [];
    for (const tool of agentTools) {
      try {
        context.registerTool({
          ...tool,
          execute: async (input) => {
            const response = await fetch("/mcp", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Accept: "application/json, text/event-stream",
                "MCP-Protocol-Version": "2025-11-25",
              },
              body: JSON.stringify({
                jsonrpc: "2.0",
                id: crypto.randomUUID(),
                method: "tools/call",
                params: { name: tool.name, arguments: input },
              }),
              signal: AbortSignal.timeout(10000),
            });
            if (!response.ok)
              throw new Error("Public clinic information is temporarily unavailable.");
            const message = await response.json();
            if (!message.result) throw new Error("Public clinic tool returned an error.");
            return message.result;
          },
        });
        registered.push(tool.name);
      } catch {
        /* WebMCP is a progressive enhancement; normal navigation remains available. */
      }
    }
    return () => {
      for (const name of registered) context.unregisterTool?.(name);
    };
  }, []);
  return null;
}
