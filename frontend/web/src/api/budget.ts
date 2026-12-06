import { apiRequest } from "./client";

export type BudgetPeriod = "week" | "month";

export interface UserBudget {
  id: string;
  amount: string;
  period_type: BudgetPeriod;
  people_count: number;
  created_at: string;
  updated_at: string;
}

export interface UserBudgetCreate {
  amount: number;
  period_type: BudgetPeriod;
  people_count: number;
}

export interface UserBudgetOverview {
  amount: string;
  period_type: BudgetPeriod;
  people_count: number;
  period_start: string;
  period_end: string;
  consumed_spending: string;
  purchase_spending: string;
  consumed_remaining_budget: string;
  purchase_remaining_budget: string;
  consumed_is_over_budget: boolean;
  purchase_is_over_budget: boolean;
  consumed_complete: boolean;
  purchase_complete: boolean;
  missing_ingredients: string[];
}

export function getBudget() {
  return apiRequest<UserBudget>("/users/me/budget");
}

export function saveBudget(data: UserBudgetCreate) {
  return apiRequest<UserBudget>("/users/me/budget", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export function deleteBudget() {
  return apiRequest<void>("/users/me/budget", {
    method: "DELETE",
  });
}

export function getBudgetOverview() {
  return apiRequest<UserBudgetOverview>("/meal-plans/budget-overview");
  
}