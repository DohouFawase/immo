import { createAsyncThunk } from "@reduxjs/toolkit";
import apiClient from "@/lib/axios";
import { getApiErrorMessage, unwrapApiResource } from "@/actions/apiErrors";

export type AuthUser = {
  id: string;
  name: string;
  last_name: string;
  email: string;
  phone: string;
  role: "owner" | "agent" | "broker" | "developer" | "tenant";
  approval_status?: "pending" | "approved" | "rejected";
  commune?: string | null;
  neighborhood?: string | null;
  agency?: string | null;
};

export type LoginCredentials = { email: string; password: string };
export type RegisterUserPayload = {
  name: string;
  last_name: string;
  email: string;
  phone: string;
  role: AuthUser["role"];
  password: string;
  password_confirmation: string;
  consent: boolean;
  identity_number?: string;
  identity_document: File;
  property_document?: File;
  commune?: string;
  neighborhood?: string;
  parcel_reference?: string;
};

function startBrowserSession(user: AuthUser): void {
  if (typeof window === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const cookieOptions = `Path=/; Max-Age=604800; SameSite=Lax${secure}`;
  document.cookie = `immogest_role=${encodeURIComponent(user.role)}; ${cookieOptions}`;
  window.localStorage.setItem("immogest-user", JSON.stringify(user));
  window.dispatchEvent(new Event("immogest:auth-changed"));
}

export async function logoutCurrentUser(): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    await apiClient.post("/logout");
  } catch {
    // Clear the local session even if the token has already expired.
  }
  window.localStorage.removeItem("immogest-user");
  document.cookie = "immogest_role=; Path=/; Max-Age=0; SameSite=Lax";
  window.dispatchEvent(new Event("immogest:auth-changed"));
}

export const loginUser = createAsyncThunk<
  AuthUser,
  LoginCredentials,
  { rejectValue: string }
>("auth/login", async (credentials, { rejectWithValue }) => {
  try {
    const response = await apiClient.post("/login", credentials);
    const user = unwrapApiResource<AuthUser>(response.data);
    if (user.approval_status !== "pending" && user.approval_status !== "rejected") startBrowserSession(user);
    return user;
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error));
  }
});

export const registerUser = createAsyncThunk<
  AuthUser,
  RegisterUserPayload,
  { rejectValue: string }
>("auth/register", async (payload, { rejectWithValue }) => {
  try {
    const formData = new FormData();
    Object.entries(payload).forEach(([key, value]) => {
      if (value !== undefined && value !== null) formData.append(key, value instanceof File ? value : String(value));
    });
    const response = await apiClient.post("/register", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    const user = unwrapApiResource<AuthUser>(response.data);
    if (user.approval_status !== "pending" && user.approval_status !== "rejected") startBrowserSession(user);
    return user;
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error));
  }
});
