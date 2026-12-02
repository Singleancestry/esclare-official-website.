# ESCLARE agent readiness — 2 December 2026

## Baseline

Official Is Agentic scan: 71/100 at 2026-12-02T01:17:07.557Z. Report: https://is-agentic.com/scan/esclareph.com . A new deployed scan is required before claiming an improved score.

The original live HTML contained zero actual application/ld+json script elements. The existing Organization/WebSite/branch graph was queued by next/script with afterInteractive; it appeared only after hydration. Accept: text/markdown returned HTML, Link was absent, the MCP card returned 404 and robots contained no Content-Signal.

## Requested fixes

| Request                   | Implementation                                                                                                                                                                                                                                                 |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. JSON-LD present        | Native server-rendered script elements replace afterInteractive scripts. JSON is serialized and less-than signs escaped to prevent script termination. Existing treatment, Article and FAQ markup benefits from the same fix.                                  |
| 2. Complete business node | Organization includes description, PostalAddress and branch contact points. Each branch explicitly declares LocalBusiness alongside its existing clinic/business types, using existing address, phone, hours and map data.                                     |
| 3. sameAs                 | Existing official branch Facebook profiles and YouTube channel are retained. No unverified directory profile was invented.                                                                                                                                     |
| 4. Several schema types   | Organization, WebSite, LocalBusiness, MedicalClinic and HealthAndBeautyBusiness on public pages; existing Article, FAQ, service, breadcrumb and video schemas remain on their relevant pages.                                                                  |
| 5. WebMCP                 | On public-page hydration, feature-detected navigator.modelContext.registerTool registers search_treatments and get_branch_details. Execution calls the same validated public MCP lookup used by server clients. Unsupported browsers retain normal navigation. |
| 6. MCP discovery          | /.well-known/mcp/server-card.json describes the real /mcp endpoint, its version, public tools and static resources. Implements the requested SEP-1649 draft shape; this is not a claim that the draft is a finalized standard.                                 |
| 7. Content Signals        | robots.txt declares search=yes, ai-input=yes, ai-train=no and preserves staff/API exclusions. Preview builds continue to disallow all crawling. Signals declare the site's policy, not a guarantee every crawler honors it.                                    |
| 8. Markdown               | GET/HEAD / with an explicit preferred Accept: text/markdown receives Markdown directly from middleware, Vary: Accept and no-store. /home.md is a separate cacheable representation. Normal browser and RSC navigation still receive HTML/RSC.                  |
| 9. Discovery Link         | Homepage RFC 8288 Link header advertises /llms.txt, /home.md and the MCP card.                                                                                                                                                                                 |

Additional verified scan findings addressed: Organization address/contactPoint, homepage Open Graph type/image, when-to-use instructions in llms.txt, meaningful Markdown 404s, and document heading order (privacy controls render after the main content in DOM order; their visual behavior is unchanged).

## Public MCP boundary

The stateless JSON Streamable HTTP endpoint handles initialize, ping, tools/list, tools/call, resources/list, resources/read and initialization/cancellation notifications. GET returns 405 because server-initiated SSE is not supported. The card advertises only implemented capabilities. Clients can negotiate 2025-11-25, 2025-06-18 or 2025-03-26.

Only published treatment metadata and official branch information are exposed. No patient, appointment, staff, medical-history, payment, authentication or database access exists in these tool handlers. Tool inputs use Zod allowlists, 120-character queries and 1-10 result limits. Unknown methods/resources/tools and invalid inputs return bounded errors. Request bodies are limited to 16 KiB and five seconds. Foreign origins are rejected; local loopback aliases must use the same port and protocol. No new package is required for this small stateless protocol subset.

WebMCP is a browser-dependent progressive enhancement. Registration and full lookup were tested with an injected modelContext-compatible browser test adapter; this does not establish native support in every browser. The public HTTP MCP endpoint works without WebMCP support.

## Cache correctness and performance

Next 16.4 overwrites custom Vary on rendered App Router pages, including when configured through middleware/next.config. A first production-mode test caught both lost Vary and an overridden cache lifetime. Returning Markdown directly preserves Vary: Accept. Homepage HTML is dynamic/no-store so an HTML cache cannot intercept a later Markdown request. This explicit cache policy avoids variant poisoning without patching Next internals or relying on undocumented CDN behavior. HTML still has Next's RSC Vary values; it is not shared-cacheable.

Images, videos, scripts, CSS and other marketing pages keep their existing static caches. Only public homepage review data is cached for one hour, tagged for invalidation by existing authorized review actions. Public review fetches have a 1.5-second deadline with the existing approved-review fallback; administrative fields are projected out before public caching. Ten warm local full-HTML response measurements were 15-52 ms, median approximately 20 ms. This is not a real-user latency claim; live verification and a fresh public scan remain necessary.

## Approved security updates

The recurring audit independently verified affected dependency versions. The user explicitly approved including and deploying its tested local patch: Next/eslint-config-next 16.4.3 -> 16.4.5; cross-spawn 7.0.6 -> 7.1.2 within existing caret ranges; ws 8.21.0 -> 8.23.0 via a same-major override. Production-only npm audit reports zero findings; the complete graph has zero critical/high and 20 moderate development-tool nodes. No major dependency upgrade, credential rotation or database/access-policy change was made. Full audit and limitations: docs/audits/security-2026-12-02.md.

## Validation

Production build and TypeScript pass on installed Next 16.4.5. Lint passes with the existing unrelated MFA navigation warning. 152 unit tests passed, followed by the dedicated public-review projection test; final suite and deployment results are recorded with the release. All 42 desktop/mobile browser cases pass across agent readiness, schema, media, consent and SEO. Private routes remain 404/no-store. Initial cache/origin test failures were fixed and rerun; the unsupported custom Vary behavior was not hidden by a weakened substring assertion.

Local standalone tracing warns about the shared node_modules junction. Hosting builds install the lockfile independently. Native WebMCP browser coverage, current database/storage policies and hosting Node patch versions remain limited as described in the audit.

Rollback: revert the agent-readiness release and redeploy; retain the security package fixes unless separately reviewed. Returning to the preceding 2cbf82b revision also restores its known vulnerable dependency versions and is an emergency-only rollback.
