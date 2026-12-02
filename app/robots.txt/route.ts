import { siteUrl } from "@/lib/seo/site";

export const dynamic = "force-static";
export function GET() {
  const preview = process.env.VERCEL_ENV === "preview";
  const privatePaths = [
    "/dashboard",
    "/admin",
    "/patients",
    "/clinical",
    "/finance",
    "/settings",
    "/lock",
    "/forgot-password",
    "/update-password",
    "/mfa",
    "/login",
    "/auth/",
    "/appointments/",
    "/clinical/",
    "/employees/",
    "/finance/",
    "/integrations/",
    "/inventory/",
    "/packages/",
    "/pos/",
    "/reports/",
    "/services/",
    "/api/",
  ];
  const body = preview
    ? "User-agent: *\nDisallow: /\n"
    : [
        "User-agent: *",
        "Allow: /",
        "Content-Signal: search=yes, ai-input=yes, ai-train=no",
        ...privatePaths.map((path) => `Disallow: ${path}`),
        "",
        `Sitemap: ${siteUrl}/sitemap.xml`,
        "",
      ].join("\n");
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600",
    },
  });
}
