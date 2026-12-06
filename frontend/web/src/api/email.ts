
import { apiRequest } from "./client";

export interface EmailChangeRequest {
  email: string;
}

export interface EmailChangeResponse {
  message: string;
}

export function requestEmailChange(data: EmailChangeRequest) {
  return apiRequest<EmailChangeResponse>("/users/me/email/change-request", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function confirmEmailChange(token: string) {
  return apiRequest<EmailChangeResponse>("/users/me/email/confirm", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
}
