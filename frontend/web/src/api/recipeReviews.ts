import { apiRequest } from "./client";

export interface RecipeReview {
  id: string;
  recipe_id: string;
  username: string;
  rating: number;
  comment: string | null;
  created_at: string;
  updated_at: string;
}

export interface RecipeReviewList {
  average_rating: number;
  review_count: number;
  reviews: RecipeReview[];
}

export interface RecipeReviewCreate {
  rating: number;
  comment?: string | null;
}

export interface RecipeReviewUpdate {
  rating?: number | null;
  comment?: string | null;
}

export function getRecipeReviews(recipeId: string, limit = 20, offset = 0) {
  const query = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });

  return apiRequest<RecipeReviewList>(
    `/recipes/${recipeId}/reviews?${query}`,
  );
}

export function createRecipeReview(
  recipeId: string,
  data: RecipeReviewCreate,
) {
  return apiRequest<RecipeReview>(`/recipes/${recipeId}/reviews`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateRecipeReview(
  reviewId: string,
  data: RecipeReviewUpdate,
) {
  return apiRequest<RecipeReview>(`/recipes/reviews/${reviewId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteRecipeReview(reviewId: string) {
  return apiRequest<void>(`/recipes/reviews/${reviewId}`, {
    method: "DELETE",
  });
}