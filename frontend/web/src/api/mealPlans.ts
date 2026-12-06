import { apiRequest } from "./client";

export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export interface MealPlan {
  id: string;
  title: string | null;
  start_date: string;
  end_date: string;
  created_at: string;
  updated_at: string;
}

export interface MealPlanCreate {
  title?: string | null;
  start_date: string;
  end_date: string;
}

export interface MealPlanEntry {
  id: string;
  meal_plan_id: string;
  recipe_id: string;
  scheduled_date: string;
  meal_type: MealType;
  servings: number;
  notes: string | null;
  created_at: string;
}

export interface MealPlanEntryCreate {
  meal_plan_id: string;
  recipe_id: string;
  scheduled_date: string;
  meal_type: MealType;
  servings?: number;
  notes?: string | null;
}

export function getMealPlans() {
  return apiRequest<MealPlan[]>("/meal-plans");
}

export function getMealPlan(mealPlanId: string) {
  return apiRequest<MealPlan>(`/meal-plans/${mealPlanId}`);
}

export function createMealPlan(data: MealPlanCreate) {
  return apiRequest<MealPlan>("/meal-plans", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function deleteMealPlan(mealPlanId: string) {
  return apiRequest<void>(`/meal-plans/${mealPlanId}`, {
    method: "DELETE",
  });
}

export function getMealPlanEntries(mealPlanId: string) {
  return apiRequest<MealPlanEntry[]>(
    `/meal-plans/${mealPlanId}/entries`,
  );
}

export function createMealPlanEntry(data: MealPlanEntryCreate) {
  return apiRequest<MealPlanEntry>("/meal-plan-entries", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function deleteMealPlanEntry(entryId: string) {
  return apiRequest<void>(`/meal-plan-entries/${entryId}`, {
    method: "DELETE",
  });
}