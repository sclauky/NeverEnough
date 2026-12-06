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
  average_rating: number;
  review_count: number;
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
  return apiRequest<RecipeDetail>(`/recipes/${recipeId}`);
}

export interface RecipeIngredientCreate {
  ingredient_id: string;
  quantity: number | null;
  unit: string | null;
  position: number;
}

export interface RecipeStepCreate {
  instruction: string;
  position: number;
}

export interface RecipeCreate {
  title: string;
  description: string | null;
  servings: number;
  prep_time_minutes: number | null;
  cook_time_minutes: number | null;
  is_public: boolean;
  ingredients: RecipeIngredientCreate[];
  steps: RecipeStepCreate[];
}

export interface RecipeIngredient {
  id: string;
  ingredient_id: string;
  quantity: string | null;
  unit: string | null;
  position: number;
}

export interface RecipeStep {
  id: string;
  instruction: string;
  position: number;
}

export interface RecipeDetail extends Recipe {
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
}

export function createRecipe(data: RecipeCreate) {
  return apiRequest<Recipe>("/recipes", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export interface RecipeUpdate {
  title?: string;
  description?: string | null;
  servings?: number;
  prep_time_minutes?: number | null;
  cook_time_minutes?: number | null;
  is_public?: boolean;
  ingredients?: RecipeIngredientCreate[];
  steps?: RecipeStepCreate[];
}

export function getMyRecipes() {
  return apiRequest<Recipe[]>("/recipes/me");
}

export function getSavedRecipes() {
  return apiRequest<Recipe[]>("/recipes/saved");
}

export function saveRecipe(recipeId: string) {
  return apiRequest<Recipe>(`/recipes/${recipeId}/save`, {
    method: "POST",
  });
}

export function unsaveRecipe(recipeId: string) {
  return apiRequest<void>(`/recipes/${recipeId}/save`, {
    method: "DELETE",
  });
}

export function updateRecipe(recipeId: string, data: RecipeUpdate) {
  return apiRequest<Recipe>(`/recipes/${recipeId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteRecipe(recipeId: string) {
  return apiRequest<void>(`/recipes/${recipeId}`, {
    method: "DELETE",
  });
}