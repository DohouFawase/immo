import { createSlice } from "@reduxjs/toolkit";
import {
  createLead,
  deleteLead,
  fetchLead,
  fetchLeads,
  updateLead,
} from "@/actions/leads";
import type { ApiLead } from "@/actions/leads";

type LeadSliceState = {
  items: ApiLead[];
  selected: ApiLead | null;
  pagination: { current_page: number; last_page: number; total: number } | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
};

const initialState: LeadSliceState = {
  items: [],
  selected: null,
  pagination: null,
  status: "idle",
  error: null,
};
const upsert = (items: ApiLead[], lead: ApiLead) => {
  const index = items.findIndex((item) => item.id === lead.id);
  if (index === -1) items.unshift(lead);
  else items[index] = lead;
};

const leadSlice = createSlice({
  name: "leads",
  initialState,
  reducers: {
    clearLeadError(state) {
      state.error = null;
    },
    clearSelectedLead(state) {
      state.selected = null;
    },
  },
  extraReducers(builder) {
    builder
      .addCase(fetchLeads.pending, (state) => {
        state.status = "loading";
        state.error = null;
        state.items = [];
        state.pagination = null;
      })
      .addCase(fetchLeads.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload.data;
        state.pagination = action.payload.meta ?? null;
      })
      .addCase(fetchLeads.rejected, (state, action) => {
        state.status = "failed";
        state.error =
          action.payload ||
          action.error.message ||
          "Chargement des contacts impossible.";
      })
      .addCase(fetchLead.fulfilled, (state, action) => {
        state.selected = action.payload;
        upsert(state.items, action.payload);
      })
      .addCase(createLead.fulfilled, (state, action) => {
        upsert(state.items, action.payload);
        state.selected = action.payload;
        state.status = "succeeded";
      })
      .addCase(updateLead.fulfilled, (state, action) => {
        upsert(state.items, action.payload);
        if (state.selected?.id === action.payload.id)
          state.selected = action.payload;
        state.status = "succeeded";
      })
      .addCase(deleteLead.fulfilled, (state, action) => {
        state.items = state.items.filter((lead) => lead.id !== action.payload);
        if (state.selected?.id === action.payload) state.selected = null;
        state.status = "succeeded";
      })
      .addMatcher(
        (action) =>
          [
            fetchLead.pending.type,
            createLead.pending.type,
            updateLead.pending.type,
            deleteLead.pending.type,
          ].includes(action.type),
        (state) => {
          state.status = "loading";
          state.error = null;
        },
      )
      .addMatcher(
        (action) =>
          [
            fetchLead.rejected.type,
            createLead.rejected.type,
            updateLead.rejected.type,
            deleteLead.rejected.type,
          ].includes(action.type),
        (state, action) => {
          state.status = "failed";
          state.error =
            (action as { payload?: string }).payload ||
            "Une opération sur le contact a échoué.";
        },
      );
  },
});

export const { clearLeadError, clearSelectedLead } = leadSlice.actions;
export default leadSlice.reducer;
