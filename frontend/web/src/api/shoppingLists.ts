import { apiRequest } from "./client";

export interface ShoppingList {
  id: string;
  meal_plan_id: string | null;
  title: string | null;
  created_at: string;
  updated_at: string;
}

export interface ShoppingListItem {
  id: string;
  shopping_list_id: string;
  ingredient_id: string | null;
  name: string;
  quantity: string | null;
  unit: string | null;
  is_purchased: boolean;
  position: number;
  created_at: string;
}

export interface ShoppingListDetail extends ShoppingList {
  items: ShoppingListItem[];
}

export interface ShoppingListCreate {
  title?: string | null;
  meal_plan_id?: string | null;
}

export interface ShoppingListItemCreate {
  ingredient_id?: string | null;
  name: string;
  quantity?: number | null;
  unit?: string | null;
  position?: number;
}

export interface ShoppingListItemUpdate {
  ingredient_id?: string | null;
  name?: string | null;
  quantity?: number | null;
  unit?: string | null;
  is_purchased?: boolean | null;
  position?: number | null;
}

export function getShoppingLists() {
  return apiRequest<ShoppingList[]>("/shopping-lists");
}

export function getShoppingList(shoppingListId: string) {
  return apiRequest<ShoppingListDetail>(`/shopping-lists/${shoppingListId}`);
}

export function createShoppingList(data: ShoppingListCreate) {
  return apiRequest<ShoppingList>("/shopping-lists", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function createShoppingListFromMealPlan(mealPlanId: string) {
  return apiRequest<ShoppingListDetail>(
    `/shopping-lists/from-meal-plan/${mealPlanId}`,
    {
      method: "POST",
    },
  );
}

export function createShoppingListItem(
  shoppingListId: string,
  data: ShoppingListItemCreate,
) {
  return apiRequest<ShoppingListItem>(
    `/shopping-lists/${shoppingListId}/items`,
    {
      method: "POST",
      body: JSON.stringify(data),
    },
  );
}

export function updateShoppingListItem(
  shoppingListId: string,
  itemId: string,
  data: ShoppingListItemUpdate,
) {
  return apiRequest<ShoppingListItem>(
    `/shopping-lists/${shoppingListId}/items/${itemId}`,
    {
      method: "PATCH",
      body: JSON.stringify(data),
    },
  );
}

export function deleteShoppingListItem(
  shoppingListId: string,
  itemId: string,
) {
  return apiRequest<void>(
    `/shopping-lists/${shoppingListId}/items/${itemId}`,
    {
      method: "DELETE",
    },
  );
}

export function deleteShoppingList(shoppingListId: string) {
  return apiRequest<void>(`/shopping-lists/${shoppingListId}`, {
    method: "DELETE",
  });
}