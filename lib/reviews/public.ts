import type { PublicReview } from "./types";

// Explicit public projection before a review enters a public-page data cache.
export function toPublicReview(review: PublicReview): PublicReview {
  return {
    id: review.id,
    reviewerDisplayName: review.reviewerDisplayName,
    reviewText: review.reviewText,
    rating: review.rating,
    reviewDate: review.reviewDate,
    source: review.source,
    originalReviewUrl: review.originalReviewUrl,
    sourceProfileUrl: review.sourceProfileUrl,
    verified: review.verified,
    featured: review.featured,
    clinicResponse: review.clinicResponse,
  };
}
