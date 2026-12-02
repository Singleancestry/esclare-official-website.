export const agentTools = [
  {
    name: "search_treatments",
    description:
      "Find public ESCLARE treatments, indicative prices and assessment links. Does not assess suitability, book appointments or access patient records.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          maxLength: 120,
          description: "Treatment name or category; empty lists public treatments.",
        },
        branch: {
          type: "string",
          enum: ["naga", "daet"],
          description: "Optional branch availability filter.",
        },
        limit: { type: "integer", minimum: 1, maximum: 10, default: 5 },
      },
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: "get_branch_details",
    description:
      "Read ESCLARE branch addresses, opening hours, official contact links and treatment exclusions. Requested visits require staff confirmation.",
    inputSchema: {
      type: "object",
      properties: { branch: { type: "string", enum: ["naga", "daet"] } },
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
] as const;

export const agentServerInfo = {
  name: "esclare-public-information",
  title: "ESCLARE Public Information",
  version: "1.0.0",
};
export const agentCapabilities = {
  tools: { listChanged: false },
  resources: { subscribe: false, listChanged: false },
};
export const agentInstructions =
  "Public clinic information only. Prices and suitability require clinic confirmation. No diagnosis, patient records, appointment booking, payments, or account access are available.";
