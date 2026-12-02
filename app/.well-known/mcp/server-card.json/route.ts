import { publicServerCard } from "@/lib/agents/public-content";

export const dynamic = "force-static";
export function GET() {
  return Response.json(publicServerCard(), {
    headers: {
      "Cache-Control": "public, max-age=3600",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
