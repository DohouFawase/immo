import axios from "axios";
import apiClient from "@/lib/axios";
import { getApiErrorMessage, unwrapApiResource } from "@/actions/apiErrors";

export type OwnerAccountRequest = {
  id: string;
  name: string;
  last_name: string;
  email: string;
  phone: string;
  role: "owner" | "broker" | "developer";
  identity_number?: string | null;
  commune?: string | null;
  neighborhood?: string | null;
  parcel_reference?: string | null;
  created_at?: string;
  has_identity_document?: boolean;
  has_property_document?: boolean;
};

export async function openAccountApprovalDocument(userId: string, kind: "identity" | "property"): Promise<void> {
  try {
    const response = await apiClient.get(`/account-approvals/${userId}/documents/${kind}`, { responseType: "blob" });
    const objectUrl = URL.createObjectURL(response.data as Blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `${kind}-document`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
  } catch (error) {
    throw new Error(getApiErrorMessage(error));
  }
}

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
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      throw new Error("Cette demande a déjà été traitée ou supprimée.");
    }
    throw new Error(getApiErrorMessage(error));
  }
}
