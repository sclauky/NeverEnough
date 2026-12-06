import { apiRequest } from "./client";

export interface Recipe {
  id: string;
  title: string;
  description: string | null;
  servings: number;
  prep_time_minutes: number | null;
  cook_time_minutes: number | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface RecipeSearchParams {
  search?: string;
  limit?: number;
  offset?: number;
}

export function getRecipes(params: RecipeSearchParams = {}) {
  const query = new URLSearchParams();

  if (params.search) query.set("search", params.search);
  if (params.limit !== undefined) query.set("limit", String(params.limit));
  if (params.offset !== undefined) query.set("offset", String(params.offset));

  const queryString = query.toString();

  return apiRequest<Recipe[]>(
    `/recipes${queryString ? `?${queryString}` : ""}`,
  );
}

export function getRecipe(recipeId: string) {
    return apiRequest<Recipe>(`/recipes/${recipeId}`);
}