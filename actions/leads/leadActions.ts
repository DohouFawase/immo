import { createAsyncThunk } from "@reduxjs/toolkit";
import apiClient from "@/lib/axios";
import { getApiErrorMessage, unwrapApiResource } from "@/actions/apiErrors";

export type ApiLead = {
  id: string;
  assigned_user_id: string | null;
  name: string;
  email: string | null;
  phone: string | null;
  investor_country: string | null;
  preferred_language: string | null;
  source: string | null;
  budget: number;
  location: string | null;
  operation: "Vente" | "Location" | "Indifférent";
  category: string;
  objective: string | null;
  status: "Nouveau" | "Qualifié" | "À relancer" | "Converti" | "Perdu";
  assigned_to: string | null;
  follow_up_at: string | null;
  created_at: string;
};

export type LeadPayload = Partial<Omit<ApiLead, "id" | "created_at">> &
  Pick<ApiLead, "name"> & { assigned_user_email?: string };
type LeadListParams = {
  source?: string;
  per_page?: number;
  page?: number;
};
type LeadPage = {
  data: ApiLead[];
  links?: unknown;
  meta?: { current_page: number; last_page: number; total: number };
};

export const fetchLeads = createAsyncThunk<
  LeadPage,
  LeadListParams | undefined,
  { rejectValue: string }
>("leads/fetchAll", async (params, { rejectWithValue }) => {
  try {
    const response = await apiClient.get("/leads", { params });
    return response.data as LeadPage;
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error));
  }
});

export const fetchLead = createAsyncThunk<
  ApiLead,
  string,
  { rejectValue: string }
>("leads/fetchOne", async (id, { rejectWithValue }) => {
  try {
    const response = await apiClient.get(`/leads/${id}`);
    return unwrapApiResource<ApiLead>(response.data);
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error));
  }
});

export const createLead = createAsyncThunk<
  ApiLead,
  LeadPayload,
  { rejectValue: string }
>("leads/create", async (lead, { rejectWithValue }) => {
  try {
    const response = await apiClient.post("/leads", lead);
    return unwrapApiResource<ApiLead>(response.data);
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error));
  }
});

export const updateLead = createAsyncThunk<
  ApiLead,
  { id: string; changes: Partial<LeadPayload> },
  { rejectValue: string }
>("leads/update", async ({ id, changes }, { rejectWithValue }) => {
  try {
    const response = await apiClient.put(`/leads/${id}`, changes);
    return unwrapApiResource<ApiLead>(response.data);
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error));
  }
});

export const deleteLead = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>("leads/delete", async (id, { rejectWithValue }) => {
  try {
    await apiClient.delete(`/leads/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error));
  }
});
