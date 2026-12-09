import { createSlice, isPending, isRejected } from "@reduxjs/toolkit";
import {
  createRentalContract,
  createRentalPayment,
  downloadRentalDocument,
  downloadRentalTemplate,
  fetchRentalContract,
  fetchRentalContracts,
  fetchRentalTemplates,
  forwardRentalContract,
  requestRentalSigningCode,
  respondToRentalContract,
  signRentalContract,
  uploadRentalTemplate,
} from "@/actions/rentals";
import type { RentalContract, RentalTemplate } from "@/actions/rentals";

type RentalSliceState = {
  contracts: RentalContract[];
  templates: RentalTemplate[];
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  signingCodeMessage: string | null;
  lastDownloadedFile: string | null;
};

const initialState: RentalSliceState = {
  contracts: [],
  templates: [],
  status: "idle",
  error: null,
  signingCodeMessage: null,
  lastDownloadedFile: null,
};

function upsertContract(
  contracts: RentalContract[],
  contract: RentalContract,
): void {
  const index = contracts.findIndex((item) => item.id === contract.id);
  if (index === -1) contracts.unshift(contract);
  else contracts[index] = contract;
}

function upsertTemplate(
  templates: RentalTemplate[],
  template: RentalTemplate,
): void {
  const index = templates.findIndex((item) => item.id === template.id);
  if (index === -1) templates.unshift(template);
  else templates[index] = template;
}

const rentalSlice = createSlice({
  name: "rentals",
  initialState,
  reducers: {
    clearRentalError(state) {
      state.error = null;
    },
    clearRentalFeedback(state) {
      state.signingCodeMessage = null;
      state.lastDownloadedFile = null;
    },
  },
  extraReducers(builder) {
    builder
      .addCase(fetchRentalContracts.fulfilled, (state, action) => {
        state.contracts = action.payload.data;
        state.status = "succeeded";
      })
      .addCase(fetchRentalContract.fulfilled, (state, action) => {
        upsertContract(state.contracts, action.payload);
        state.status = "succeeded";
      })
      .addCase(createRentalContract.fulfilled, (state, action) => {
        upsertContract(state.contracts, action.payload);
        state.status = "succeeded";
      })
      .addCase(forwardRentalContract.fulfilled, (state, action) => {
        upsertContract(state.contracts, action.payload);
        state.status = "succeeded";
      })
      .addCase(respondToRentalContract.fulfilled, (state, action) => {
        upsertContract(state.contracts, action.payload);
        state.status = "succeeded";
      })
      .addCase(signRentalContract.fulfilled, (state, action) => {
        upsertContract(state.contracts, action.payload);
        state.status = "succeeded";
      })
      .addCase(createRentalPayment.fulfilled, (state, action) => {
        const contract = state.contracts.find(
          (item) => item.id === action.payload.rental_contract_id,
        );
        if (contract)
          contract.payments = [...(contract.payments || []), action.payload];
        state.status = "succeeded";
      })
      .addCase(fetchRentalTemplates.fulfilled, (state, action) => {
        state.templates = action.payload;
        state.status = "succeeded";
      })
      .addCase(uploadRentalTemplate.fulfilled, (state, action) => {
        upsertTemplate(state.templates, action.payload);
        state.status = "succeeded";
      })
      .addCase(requestRentalSigningCode.fulfilled, (state, action) => {
        state.signingCodeMessage = action.payload;
        state.status = "succeeded";
      })
      .addCase(downloadRentalDocument.fulfilled, (state, action) => {
        state.lastDownloadedFile = action.payload;
        state.status = "succeeded";
      })
      .addCase(downloadRentalTemplate.fulfilled, (state, action) => {
        state.lastDownloadedFile = action.payload;
        state.status = "succeeded";
      })
      .addMatcher(
        isPending(
          fetchRentalContracts,
          fetchRentalContract,
          createRentalContract,
          forwardRentalContract,
          respondToRentalContract,
          requestRentalSigningCode,
          signRentalContract,
          createRentalPayment,
          fetchRentalTemplates,
          uploadRentalTemplate,
          downloadRentalDocument,
          downloadRentalTemplate,
        ),
        (state) => {
          state.status = "loading";
          state.error = null;
        },
      )
      .addMatcher(
        isRejected(
          fetchRentalContracts,
          fetchRentalContract,
          createRentalContract,
          forwardRentalContract,
          respondToRentalContract,
          requestRentalSigningCode,
          signRentalContract,
          createRentalPayment,
          fetchRentalTemplates,
          uploadRentalTemplate,
          downloadRentalDocument,
          downloadRentalTemplate,
        ),
        (state, action) => {
          state.status = "failed";
          state.error =
            typeof action.payload === "string"
              ? action.payload
              : action.error.message || "Une opération sur le bail a échoué.";
        },
      );
  },
});

export const { clearRentalError, clearRentalFeedback } = rentalSlice.actions;
export default rentalSlice.reducer;
