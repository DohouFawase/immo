import { createAsyncThunk } from "@reduxjs/toolkit";
import apiClient from "@/lib/axios";
import { getApiErrorMessage, unwrapApiResource } from "@/actions/apiErrors";

export type VisitStatus = "requested" | "scheduled" | "confirmed" | "completed" | "cancelled";
export type VisitRole = "owner" | "agent" | "broker" | "developer" | "tenant";

export type ApiVisit = {
  id: string;
  property_id: string;
  user_id: string | null;
  lead_id: string | null;
  scheduled_at: string;
  status: VisitStatus;
  notes: string | null;
  visitor_name: string | null;
  visitor_email: string | null;
  visitor_phone: string | null;
  property: {
    id: string;
    title: string;
    category: string;
    commune: string;
    neighborhood: string;
  } | null;
  created_at: string;
};

export type VisitListParams = { per_page?: number };
export type VisitPayload = {
  property_id: string;
  visitor_name?: string;
  visitor_email?: string;
  visitor_phone?: string;
  scheduled_at: string;
  notes?: string;
};

type VisitPage = { data: ApiVisit[]; links?: unknown; meta?: { current_page: number; last_page: number; total: number } };

export const fetchVisits = createAsyncThunk<VisitPage, VisitListParams, { rejectValue: string }>(
  "visits/fetchAll",
  async (params, { rejectWithValue }) => {
    try {
      const response = await apiClient.get("/visits", { params });
      return response.data as VisitPage;
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);

export const createVisit = createAsyncThunk<ApiVisit, VisitPayload, { rejectValue: string }>(
  "visits/create",
  async (payload, { rejectWithValue }) => {
    try {
      const response = await apiClient.post("/visits", payload);
      return unwrapApiResource<ApiVisit>(response.data);
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);

export const updateVisit = createAsyncThunk<ApiVisit, { id: string; changes: Partial<Pick<ApiVisit, "scheduled_at" | "status" | "notes">> }, { rejectValue: string }>(
  "visits/update",
  async ({ id, changes }, { rejectWithValue }) => {
    try {
      const response = await apiClient.patch(`/visits/${id}`, changes);
      return unwrapApiResource<ApiVisit>(response.data);
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);

export const deleteVisit = createAsyncThunk<string, string, { rejectValue: string }>(
  "visits/delete",
  async (id, { rejectWithValue }) => {
    try {
      await apiClient.delete(`/visits/${id}`);
      return id;
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);
