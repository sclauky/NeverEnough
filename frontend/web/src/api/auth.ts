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

export interface UserResponse {
  id: string;
  email: string;
  username: string;
}

export function login(credentials: LoginCredentials) {
  return apiRequest<AuthResponse>("/users/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
}

export function register(data: RegisterData) {
  return apiRequest<UserResponse>("/users/register", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function getCurrentUser(token: string) {
  return apiRequest<UserResponse>("/users/me", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}