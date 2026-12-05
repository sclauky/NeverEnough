import { apiRequest } from "./client";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  username: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
}

export interface UserPublic {
  id: string;
  username: string;
  profile_picture_url: string | null;
}

export interface UserMe extends UserPublic {
  email: string;
  is_active: boolean;
  created_at: string;
}

export function login(credentials: LoginCredentials) {
  return apiRequest<AuthResponse>("/users/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
}

export function register(data: RegisterData) {
  return apiRequest<UserMe>("/users/register", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function getCurrentUser(token: string) {
  return apiRequest<UserPublic>("/users/me", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}