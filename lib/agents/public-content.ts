import { z } from "zod";
import { clinicBranches, isTreatmentAvailable } from "@/lib/clinic/details";
import { BUSINESS_NAME } from "@/lib/clinic/brand";
import { getVisibleEducationArticles } from "@/lib/content/skin-education";
import { treatments, formatTreatmentPrice } from "@/lib/services/catalog";
import { siteUrl } from "@/lib/seo/site";
import { agentCapabilities, agentInstructions, agentServerInfo, agentTools } from "./definitions";

const branch = z.enum(["naga", "daet"]).optional();
const searchInput = z
  .object({
    query: z.string().trim().max(120).optional(),
    branch,
    limit: z.number().int().min(1).max(10).default(5),
  })
  .strict();
const branchInput = z.object({ branch }).strict();
const publicTreatments = treatments.filter(
  (t) => t.public && t.publicationStatus !== "regulatory-review",
);

export function executePublicTool(name: string, input: unknown) {
  if (name === "search_treatments") {
    const parsed = searchInput.parse(input);
    const query = (parsed.query ?? "").toLocaleLowerCase("en-PH");
    const matches = publicTreatments.filter(
      (t) =>
        `${t.name} ${t.category} ${t.summary}`.toLocaleLowerCase("en-PH").includes(query) &&
        (!parsed.branch || isTreatmentAvailable(parsed.branch, t.name)),
    );
    return {
      total: matches.length,
      treatments: matches.slice(0, parsed.limit).map((t) => ({
        name: t.name,
        category: t.category,
        summary: t.summary,
        price: formatTreatmentPrice(t),
        doctorRequired: t.doctorRequired,
        url: `${siteUrl}/treatments/${t.slug}`,
        requestUrl: `${siteUrl}/appointment-request?treatment=${t.slug}`,
      })),
      notice: agentInstructions,
    };
  }
  if (name === "get_branch_details") {
    const parsed = branchInput.parse(input);
    return {
      branches: clinicBranches
        .filter((b) => !parsed.branch || b.code === parsed.branch)
        .map((b) => ({
          code: b.code,
          name: b.name,
          address: b.address,
          phone: b.phone,
          hours: b.schedule,
          timezone: b.timezone,
          doctorSchedule: b.doctorSchedule,
          unavailableTreatments: b.unavailableTreatments,
          url: `${siteUrl}/branches/${b.code}`,
          facebook: b.facebook,
          messenger: b.messenger,
          maps: b.maps,
        })),
      notice: agentInstructions,
    };
  }
  throw new Error("Unknown public tool");
}

export function homepageMarkdown() {
  return [
    `# ${BUSINESS_NAME}`,
    "",
    "> Aesthetic and laser clinic in Naga City and Daet, Bicol, Philippines.",
    "",
    "## Plan your visit",
    "",
    "Appointments are requests until your selected branch confirms availability. No booking deposit is required.",
    `[Request an assessment](${siteUrl}/appointment-request). Doctor-required procedures need a consultation. No treatment outcome is guaranteed.`,
    "",
    "## Branches",
    "",
    ...clinicBranches.flatMap((b) => [
      `### ${b.name}`,
      `- Address: ${b.address}`,
      `- Phone: ${b.phone}`,
      `- Hours: ${b.schedule} (${b.timezone})`,
      `- Doctor availability: ${b.doctorSchedule}`,
      `- Treatment exclusions: ${b.unavailableTreatments.join(", ") || "Contact the branch to confirm availability"}`,
      `- [Branch information](${siteUrl}/branches/${b.code}) | [Facebook](${b.facebook}) | [Directions](${b.maps})`,
      "",
    ]),
    "## Public treatments",
    "",
    "Indicative prices in Philippine pesos; the linked treatment pages and clinic confirmation are authoritative.",
    "",
    ...publicTreatments.map(
      (t) =>
        `- [${t.name}](${siteUrl}/treatments/${t.slug}): ${t.summary} Price: ${formatTreatmentPrice(t)}.${t.doctorRequired ? " Doctor assessment required." : ""}`,
    ),
    "",
    "## Skin education",
    "",
    ...getVisibleEducationArticles().map(
      (a) => `- [${a.title}](${siteUrl}/skin-education/${a.slug}): ${a.excerpt}`,
    ),
    "",
    "## More information",
    "",
    ...["promos", "about", "faq", "aftercare", "contact", "privacy"].map(
      (p) => `- [${p}](${siteUrl}/${p})`,
    ),
    `- [Agent resource index](${siteUrl}/llms.txt)`,
    `- [MCP server card](${siteUrl}/.well-known/mcp/server-card.json)`,
    "",
  ].join("\n");
}

export function publicServerCard() {
  return {
    name: agentServerInfo.name,
    version: "1.0",
    serverInfo: agentServerInfo,
    protocolVersion: "2025-11-25",
    description: agentInstructions,
    documentationUrl: `${siteUrl}/llms.txt`,
    transport: { type: "streamable-http", endpoint: `${siteUrl}/mcp` },
    capabilities: agentCapabilities,
    authentication: { required: false, schemes: [] },
    instructions: agentInstructions,
    tools: agentTools,
    resources: [
      { name: "homepage", uri: `${siteUrl}/home.md`, mimeType: "text/markdown" },
      { name: "server-card", uri: "mcp://server-card.json", mimeType: "application/json" },
    ],
  };
}
