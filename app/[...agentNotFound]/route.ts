import { prefersMarkdown } from "@/lib/agents/negotiation";
import { siteUrl } from "@/lib/seo/site";

export function GET(request: Request) {
  const markdown = prefersMarkdown(request.headers.get("accept"));
  const body = markdown
    ? `# Page not found\n\nThis ESCLARE address is unavailable. Use the [homepage](${siteUrl}/), [agent resource index](${siteUrl}/llms.txt) or [sitemap](${siteUrl}/sitemap.xml) to find public clinic information.\n`
    : '<!doctype html><html lang="en"><head><title>Page not found | ESCLARE</title><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#FBF8F2;color:#481827;font:18px Georgia,serif"><main style="min-height:100vh;display:grid;place-content:center;text-align:center;padding:24px;box-sizing:border-box"><p>404 · Page not found</p><h1>This page is not available.</h1><p style="color:#62595C">The address may have changed, or the page may no longer exist.</p><p><a style="color:#481827" href="/">Return to the ESCLARE homepage</a></p></main></body></html>';
  return new Response(body, {
    status: 404,
    headers: {
      "Content-Type": markdown ? "text/markdown; charset=utf-8" : "text/html; charset=utf-8",
      Vary: "Accept",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
