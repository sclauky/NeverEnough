import { apiRequest } from "./client";

export interface ShoppingOptimizationItem {
  ingredient_id: string;
  product_id: string;
  product_name: string;
  brand: string | null;
  required_quantity: string;
  unit: string;
  packages_needed: number;
  package_quantity: string;
  package_unit: string;
  package_price: string;
  consumed_cost: string;
  purchase_cost: string;
  currency_code: string;
  store_id: string;
  store_name: string;
  chain_name: string | null;
}

export interface ShoppingOptimizationResult {
  complete: boolean;
  missing_ingredients: string[];
  total: string;
  currency_code: string;
  items: ShoppingOptimizationItem[];
}

export interface ShoppingStoreOptimization {
  store_id: string;
  store_name: string;
  chain_name: string | null;
  address: string | null;
  city: string | null;
  consumed_optimization: ShoppingOptimizationResult;
  purchase_optimization: ShoppingOptimizationResult;
}

export interface ShoppingUnpricedItem {
  item_id: string;
  name: string;
  reason: string;
}

export interface ShoppingMultiStoreOptimization {
  consumed_optimization: ShoppingOptimizationResult | null;
  purchase_optimization: ShoppingOptimizationResult | null;
}

export interface ShoppingListOptimization {
  shopping_list_id: string;
  shopping_list_title: string | null;
  stores: ShoppingStoreOptimization[];
  multi_store_optimization: ShoppingMultiStoreOptimization;
  unpriced_items: ShoppingUnpricedItem[];
}

export function getShoppingListOptimization(shoppingListId: string) {
  return apiRequest<ShoppingListOptimization>(
    `/shopping-lists/${shoppingListId}/optimization`,
  );
}