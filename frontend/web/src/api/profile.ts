import { apiRequest } from "./client";

export interface ProfileUpdate {
  username: string;
}

export interface PasswordUpdate {
  current_password: string;
  new_password: string;
  confirm_new_password: string;
}

export function updateProfile(data: ProfileUpdate) {
  return apiRequest<void>("/users/me", {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function updatePassword(data: PasswordUpdate) {
  return apiRequest<void>("/users/me/password", {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}