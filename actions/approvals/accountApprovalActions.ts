import apiClient from "@/lib/axios";
import { getApiErrorMessage, unwrapApiResource } from "@/actions/apiErrors";

export type OwnerAccountRequest = {
  id: string;
  name: string;
  last_name: string;
  email: string;
  phone: string;
  commune?: string | null;
  neighborhood?: string | null;
  created_at?: string;
};

export async function fetchOwnerAccountRequests(): Promise<OwnerAccountRequest[]> {
  try {
    const response = await apiClient.get("/account-approvals");
    const result = unwrapApiResource<OwnerAccountRequest[] | { data: OwnerAccountRequest[] }>(response.data);
    return Array.isArray(result) ? result : result.data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error));
  }
}

export async function reviewOwnerAccountRequest(userId: string, decision: "approved" | "rejected", note?: string): Promise<void> {
  try {
    await apiClient.post(`/account-approvals/${userId}/review`, {
      decision,
      note,
    });
  } catch (error) {
    throw new Error(getApiErrorMessage(error));
  }
}
