import { createAsyncThunk } from "@reduxjs/toolkit";
import apiClient from "@/lib/axios";
import { getApiErrorMessage, unwrapApiResource } from "@/actions/apiErrors";

export type ApiProperty = {
  id: string;
  owner_id: string | null;
  agent_id: string | null;
  submitted_by_id: string | null;
  owner_approved_at?: string | null;
  agent_approved_at?: string | null;
  review_note?: string | null;
  title: string;
  category: string;
  operation: "Vente" | "Location";
  commune: string;
  neighborhood: string;
  price: number;
  period: "jour" | "mois" | "an" | null;
  area: number;
  bedrooms?: number | null;
  available_rooms?: number | null;
  living_rooms?: number | null;
  bathrooms?: number | null;
  toilets?: number | null;
  room_kind?: string | null;
  sanitary?: string | null;
  entrance?: string | null;
  kitchen?: string | null;
  furnished?: boolean | null;
  fenced: boolean;
  land_title?: string | null;
  subdivision?: string | null;
  access?: string | null;
  utilities?: string[] | null;
  description?: string | null;
  estimated_monthly_rent?: number | null;
  occupancy_rate?: number | null;
  agent_name?: string | null;
  agent_phone?: string | null;
  status: string;
  photos?: { id?: string; url: string; position?: number }[];
  created_at: string;
};

export type PropertyPayload = Omit<
  ApiProperty,
  "id" | "owner_id" | "agent_id" | "submitted_by_id" | "owner_approved_at" | "agent_approved_at" | "review_note" | "created_at" | "photos"
> & {
  owner_id?: string;
  owner_email?: string;
  agent_email?: string;
  photos?: { url: string }[];
};

type PropertyListParams = {
  page?: number;
  per_page?: number;
};
type PropertyPage = {
  data: ApiProperty[];
  links?: unknown;
  meta?: { current_page: number; last_page: number; total: number };
};

export const fetchProperties = createAsyncThunk<
  PropertyPage,
  PropertyListParams | undefined,
  { rejectValue: string }
>("properties/fetchAll", async (params, { rejectWithValue }) => {
  try {
    const response = await apiClient.get("/properties", { params });
    return response.data as PropertyPage;
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error));
  }
});

export const fetchProperty = createAsyncThunk<
  ApiProperty,
  string,
  { rejectValue: string }
>("properties/fetchOne", async (id, { rejectWithValue }) => {
  try {
    const response = await apiClient.get(`/properties/${id}`);
    return unwrapApiResource<ApiProperty>(response.data);
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error));
  }
});

export const createProperty = createAsyncThunk<
  ApiProperty,
  PropertyPayload,
  { rejectValue: string }
>("properties/create", async (property, { rejectWithValue }) => {
  try {
    const response = await apiClient.post("/properties", property);
    return unwrapApiResource<ApiProperty>(response.data);
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error));
  }
});

export const updateProperty = createAsyncThunk<
  ApiProperty,
  { id: string; changes: Partial<PropertyPayload> },
  { rejectValue: string }
>("properties/update", async ({ id, changes }, { rejectWithValue }) => {
  try {
    const response = await apiClient.put(`/properties/${id}`, changes);
    return unwrapApiResource<ApiProperty>(response.data);
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error));
  }
});

export const deleteProperty = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>("properties/delete", async (id, { rejectWithValue }) => {
  try {
    await apiClient.delete(`/properties/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error));
  }
});

export const reviewProperty = createAsyncThunk<
  ApiProperty,
  { id: string; decision: "approved" | "rejected"; note?: string },
  { rejectValue: string }
>("properties/review", async ({ id, ...payload }, { rejectWithValue }) => {
  try {
    const response = await apiClient.post(`/properties/${id}/review`, payload);
    return unwrapApiResource<ApiProperty>(response.data);
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error));
  }
});
