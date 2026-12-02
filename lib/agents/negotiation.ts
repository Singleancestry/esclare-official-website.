export function prefersMarkdown(accept: string | null) {
  if (!accept) return false;
  const ranges = accept
    .toLowerCase()
    .split(",")
    .map((part) => {
      const [type, ...params] = part.trim().split(";");
      const quality = params.find((p) => p.trim().startsWith("q="));
      const q = quality ? Number(quality.trim().slice(2)) : 1;
      return { type, q: Number.isFinite(q) && q >= 0 && q <= 1 ? q : 0 };
    });
  const markdown = Math.max(0, ...ranges.filter((r) => r.type === "text/markdown").map((r) => r.q));
  const htmlRanges =
    ["text/html", "text/*", "*/*"]
      .map((type) => ranges.filter((r) => r.type === type))
      .find((matches) => matches.length > 0) ?? [];
  const html = Math.max(0, ...htmlRanges.map((r) => r.q));
  return markdown > 0 && markdown >= html;
}
