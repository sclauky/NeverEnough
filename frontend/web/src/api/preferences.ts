
import { apiRequest } from "./client";

export type DietaryPreference =
  | "vegetarian"
  | "vegan"
  | "pescatarian"
  | "halal"
  | "kosher";

export type Allergy =
  | "peanuts"
  | "tree_nuts"
  | "milk"
  | "eggs"
  | "soy"
  | "wheat"
  | "fish"
  | "shellfish"
  | "sesame";

export type KitchenEquipment =
  | "oven"
  | "microwave"
  | "air_fryer"
  | "stovetop"
  | "kettle"
  | "toaster"
  | "blender"
  | "food_processor"
  | "rice_cooker";

export interface UserPreferences {
  dietary_preferences: DietaryPreference[];
  allergies: Allergy[];
  kitchen_equipment: KitchenEquipment[];
}

export function getPreferences() {
  return apiRequest<UserPreferences>("/users/me/preferences");
}

export function updatePreferences(data: UserPreferences) {
  return apiRequest<UserPreferences>("/users/me/preferences", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}