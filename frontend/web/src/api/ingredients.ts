import { apiRequest } from "./client";

export interface Ingredient {
  id: string;
  name: string;
  category: string | null;
  parent_id: string | null;
  created_at: string;
}

export interface IngredientSearchParams {
  search?: string;
  category?: string;
  parent_id?: string;
  include_variants?: boolean;
  limit?: number;
  offset?: number;
}

export function getIngredients(params: IngredientSearchParams = {}) {
  const query = new URLSearchParams();

  if (params.search) query.set("search", params.search);
  if (params.category) query.set("category", params.category);
  if (params.parent_id) query.set("parent_id", params.parent_id);
  if (params.include_variants !== undefined) {
    query.set("include_variants", String(params.include_variants));
  }
  if (params.limit !== undefined) query.set("limit", String(params.limit));
  if (params.offset !== undefined) query.set("offset", String(params.offset));

  const queryString = query.toString();

  return apiRequest<Ingredient[]>(
    `/ingredients${queryString ? `?${queryString}` : ""}`,
  );
}