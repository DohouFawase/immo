import { createSlice, isPending, isRejected } from "@reduxjs/toolkit";
import { createVisit, deleteVisit, fetchVisits, updateVisit } from "@/actions/visits";
import type { ApiVisit } from "@/actions/visits";

type VisitState = {
  items: ApiVisit[];
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
};

const initialState: VisitState = { items: [], status: "idle", error: null };

function upsert(items: ApiVisit[], visit: ApiVisit) {
  const index = items.findIndex((item) => item.id === visit.id);
  if (index === -1) items.unshift(visit);
  else items[index] = visit;
}

const visitSlice = createSlice({
  name: "visits",
  initialState,
  reducers: { clearVisitError(state) { state.error = null; } },
  extraReducers(builder) {
    builder
      .addCase(fetchVisits.pending, (state) => { state.items = []; state.status = "loading"; state.error = null; })
      .addCase(fetchVisits.fulfilled, (state, action) => { state.items = action.payload.data; state.status = "succeeded"; })
      .addCase(createVisit.fulfilled, (state, action) => { upsert(state.items, action.payload); state.status = "succeeded"; })
      .addCase(updateVisit.fulfilled, (state, action) => { upsert(state.items, action.payload); state.status = "succeeded"; })
      .addCase(deleteVisit.fulfilled, (state, action) => { state.items = state.items.filter((visit) => visit.id !== action.payload); state.status = "succeeded"; })
      .addMatcher(isPending(fetchVisits, createVisit, updateVisit, deleteVisit), (state) => { state.status = "loading"; state.error = null; })
      .addMatcher(isRejected(fetchVisits, createVisit, updateVisit, deleteVisit), (state, action) => {
        state.status = "failed";
        state.error = typeof action.payload === "string" ? action.payload : action.error.message || "Une opération sur la visite a échoué.";
      });
  },
});

export const { clearVisitError } = visitSlice.actions;
export default visitSlice.reducer;
