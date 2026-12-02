import { expect, it } from "vitest";
import { toPublicReview } from "@/lib/reviews/public";
import { ownerSuppliedReviews } from "@/lib/reviews/owner-supplied";

it("excludes administrative notes and workflow metadata from public cached reviews", () => {
  const privateReview = {
    ...ownerSuppliedReviews[0],
    adminNotes: "Private moderation note",
    archivedAt: "2026-01-01",
    importedAt: "2025-01-01",
    displayOrder: 1,
    published: true,
  };
  const publicReview = toPublicReview(privateReview);
  expect(publicReview.reviewText).toBe(privateReview.reviewText);
  expect(JSON.stringify(publicReview)).not.toContain("Private moderation note");
  expect(publicReview).not.toHaveProperty("adminNotes");
  expect(publicReview).not.toHaveProperty("archivedAt");
  expect(publicReview).not.toHaveProperty("published");
});
