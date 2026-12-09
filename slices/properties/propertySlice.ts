import { createSlice } from "@reduxjs/toolkit";
import {
  createProperty,
  deleteProperty,
  fetchProperties,
  fetchProperty,
  reviewProperty,
  updateProperty,
} from "@/actions/properties";
import type { ApiProperty } from "@/actions/properties";

type PropertySliceState = {
  items: ApiProperty[];
  selected: ApiProperty | null;
  pagination: { current_page: number; last_page: number; total: number } | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
};

const initialState: PropertySliceState = {
  items: [],
  selected: null,
  pagination: null,
  status: "idle",
  error: null,
};
const upsert = (items: ApiProperty[], property: ApiProperty) => {
  const index = items.findIndex((item) => item.id === property.id);
  if (index === -1) items.unshift(property);
  else items[index] = property;
};

const propertySlice = createSlice({
  name: "properties",
  initialState,
  reducers: {
    clearPropertyError(state) {
      state.error = null;
    },
    clearSelectedProperty(state) {
      state.selected = null;
    },
  },
  extraReducers(builder) {
    builder
      .addCase(fetchProperties.pending, (state) => {
        state.status = "loading";
        state.error = null;
        state.items = [];
        state.pagination = null;
      })
      .addCase(fetchProperties.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload.data;
        state.pagination = action.payload.meta ?? null;
      })
      .addCase(fetchProperties.rejected, (state, action) => {
        state.status = "failed";
        state.error =
          action.payload ||
          action.error.message ||
          "Chargement des biens impossible.";
      })
      .addCase(fetchProperty.fulfilled, (state, action) => {
        state.selected = action.payload;
        upsert(state.items, action.payload);
      })
      .addCase(createProperty.fulfilled, (state, action) => {
        upsert(state.items, action.payload);
        state.selected = action.payload;
        state.status = "succeeded";
      })
      .addCase(updateProperty.fulfilled, (state, action) => {
        upsert(state.items, action.payload);
        if (state.selected?.id === action.payload.id)
          state.selected = action.payload;
        state.status = "succeeded";
      })
      .addCase(reviewProperty.fulfilled, (state, action) => {
        if (action.payload.status === "pending_review" || action.payload.submitted_by_id === action.payload.agent_id) {
          upsert(state.items, action.payload);
        } else {
          state.items = state.items.filter((item) => item.id !== action.payload.id);
          if (state.selected?.id === action.payload.id) state.selected = null;
        }
        state.status = "succeeded";
      })
      .addCase(deleteProperty.fulfilled, (state, action) => {
        state.items = state.items.filter(
          (property) => property.id !== action.payload,
        );
        if (state.selected?.id === action.payload) state.selected = null;
        state.status = "succeeded";
      })
      .addMatcher(
        (action) =>
          [
            createProperty.pending.type,
            updateProperty.pending.type,
            reviewProperty.pending.type,
            deleteProperty.pending.type,
            fetchProperty.pending.type,
          ].includes(action.type),
        (state) => {
          state.status = "loading";
          state.error = null;
        },
      )
      .addMatcher(
        (action) =>
          [
            createProperty.rejected.type,
            updateProperty.rejected.type,
            reviewProperty.rejected.type,
            deleteProperty.rejected.type,
            fetchProperty.rejected.type,
          ].includes(action.type),
        (state, action) => {
          state.status = "failed";
          state.error =
            (action as { payload?: string }).payload ||
            "Une opération sur le bien a échoué.";
        },
      );
  },
});

export const { clearPropertyError, clearSelectedProperty } =
  propertySlice.actions;
export default propertySlice.reducer;
