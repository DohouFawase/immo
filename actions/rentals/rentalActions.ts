import { createAsyncThunk } from "@reduxjs/toolkit";
import type { AxiosResponse } from "axios";
import apiClient from "@/lib/axios";
import { getApiErrorMessage, unwrapApiResource } from "@/actions/apiErrors";

export type RentalInstallment = {
  id: string;
  due_at: string;
  amount: number;
  kind: string;
  status: string;
};

export type RentalContract = {
  id: string;
  property_id: string;
  leased_space_type: "entire_home" | "room";
  leased_space_label: string | null;
  common_areas: string | null;
  template_id: string | null;
  owner_id: string;
  landlord_name: string;
  tenant_id: string | null;
  agent_id: string | null;
  tenant_name: string;
  tenant_email: string;
  delivery_route: "direct" | "agent";
  starts_at: string;
  ends_at: string;
  rent_amount: number;
  rent_frequency: string;
  payment_plan: string;
  security_deposit: number;
  due_day: number | null;
  has_contract_document: boolean;
  contract_articles: { title: string; content: string }[];
  has_move_in_inventory: boolean;
  tenant_downloaded_at: string | null;
  tenant_inventory_downloaded_at: string | null;
  contract_sha256: string | null;
  legal_template_version: string | null;
  status: string;
  installments?: RentalInstallment[];
  payments?: RentalPayment[];
  events?: RentalContractEvent[];
  signatures?: RentalContractSignature[];
  created_at: string;
};

export type RentalPayment = {
  id: string;
  rental_contract_id: string;
  rental_installment_id: string | null;
  payer_id: string;
  payee_id: string;
  amount: number;
  kind: "rent" | "security_deposit";
  method: string | null;
  status: string;
  provider_reference: string | null;
  paid_at: string | null;
};

export type RentalContractEvent = {
  id: string;
  event_type: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
};
export type RentalContractSignature = {
  signer_role: string;
  signer_name: string;
  signer_email: string;
  document_sha256: string;
  signature_sha256: string;
  signed_at: string;
};
export type RentalTemplate = {
  id: string;
  owner_id: string;
  name: string;
  original_name: string;
  mime_type: string;
  file_size: number;
  is_active: boolean;
  created_at: string;
};
export type RentalCollection<T> = {
  data: T[];
  links?: unknown;
  meta?: { current_page: number; last_page: number; total: number };
};
export type RentalListParams = {
  email?: string;
  owner_email?: string;
  agent_email?: string;
  user_id?: string;
  page?: number;
};
export type ForwardRentalPayload = {
  agent_id?: string;
  agent_email: string;
  tenant_email: string;
};
export type RespondToRentalPayload = {
  tenant_email: string;
  response: "accepted" | "changes_requested" | "declined";
  message?: string;
};
export type RentalSigningCodePayload = {
  email: string;
  role: "owner" | "tenant";
};
export type SignRentalPayload = {
  email: string;
  role: "owner" | "tenant";
  code: string;
  signer_name: string;
  signature_data: string;
  consent: boolean;
};
export type RentalPaymentPayload = {
  payer_id: string;
  rental_installment_id?: string;
  amount: number;
  kind: "rent" | "security_deposit";
  method: "mobile_money" | "bank_transfer" | "cash" | "card";
  provider_reference?: string;
  metadata?: Record<string, unknown>;
};
export type UploadRentalTemplatePayload = {
  name: string;
  document: File;
};

function resourcePage<T>(data: unknown): RentalCollection<T> {
  if (
    typeof data === "object" &&
    data !== null &&
    "data" in data &&
    Array.isArray(data.data)
  ) {
    return data as RentalCollection<T>;
  }
  return { data: [] };
}

function saveDownload(
  response: AxiosResponse<Blob>,
  fallbackName: string,
): string {
  const filename =
    response.headers["content-disposition"]?.match(
      /filename="?([^";]+)"?/i,
    )?.[1] || fallbackName;
  const objectUrl = URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(objectUrl);
  return filename;
}

export const fetchRentalContracts = createAsyncThunk<
  RentalCollection<RentalContract>,
  RentalListParams,
  { rejectValue: string }
>("rentals/fetchContracts", async (params, { rejectWithValue }) => {
  try {
    const response = await apiClient.get("/rental-contracts", { params });
    return resourcePage<RentalContract>(response.data);
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error));
  }
});

export const fetchRentalContract = createAsyncThunk<
  RentalContract,
  string,
  { rejectValue: string }
>("rentals/fetchContract", async (id, { rejectWithValue }) => {
  try {
    const response = await apiClient.get(`/rental-contracts/${id}`);
    return unwrapApiResource<RentalContract>(response.data);
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error));
  }
});

export const createRentalContract = createAsyncThunk<
  RentalContract,
  FormData,
  { rejectValue: string }
>("rentals/createContract", async (formData, { rejectWithValue }) => {
  try {
    const response = await apiClient.post("/rental-contracts", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return unwrapApiResource<RentalContract>(response.data);
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error));
  }
});

export const forwardRentalContract = createAsyncThunk<
  RentalContract,
  { id: string; payload: ForwardRentalPayload },
  { rejectValue: string }
>("rentals/forwardContract", async ({ id, payload }, { rejectWithValue }) => {
  try {
    const response = await apiClient.post(
      `/rental-contracts/${id}/forward`,
      payload,
    );
    return unwrapApiResource<RentalContract>(response.data);
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error));
  }
});

export const respondToRentalContract = createAsyncThunk<
  RentalContract,
  { id: string; payload: RespondToRentalPayload },
  { rejectValue: string }
>("rentals/respondToContract", async ({ id, payload }, { rejectWithValue }) => {
  try {
    const response = await apiClient.post(
      `/rental-contracts/${id}/respond`,
      payload,
    );
    return unwrapApiResource<RentalContract>(response.data);
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error));
  }
});

export const requestRentalSigningCode = createAsyncThunk<
  string,
  { id: string; payload: RentalSigningCodePayload },
  { rejectValue: string }
>(
  "rentals/requestSigningCode",
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(
        `/rental-contracts/${id}/signing-code/${payload.role}`,
        { email: payload.email },
      );
      return response.data?.message || "Le code de signature a été envoyé.";
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);

export const signRentalContract = createAsyncThunk<
  RentalContract,
  { id: string; payload: SignRentalPayload },
  { rejectValue: string }
>("rentals/signContract", async ({ id, payload }, { rejectWithValue }) => {
  try {
    const response = await apiClient.post(
      `/rental-contracts/${id}/sign/${payload.role}`,
      {
        email: payload.email,
        code: payload.code,
        signer_name: payload.signer_name,
        signature_data: payload.signature_data,
        consent: payload.consent,
      },
    );
    return unwrapApiResource<RentalContract>(response.data);
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error));
  }
});

export const createRentalPayment = createAsyncThunk<
  RentalPayment,
  { contractId: string; payload: RentalPaymentPayload },
  { rejectValue: string }
>(
  "rentals/createPayment",
  async ({ contractId, payload }, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(
        `/rental-contracts/${contractId}/payments`,
        payload,
      );
      return unwrapApiResource<RentalPayment>(response.data);
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);

export const fetchRentalTemplates = createAsyncThunk<
  RentalTemplate[],
  void,
  { rejectValue: string }
>("rentals/fetchTemplates", async (_, { rejectWithValue }) => {
  try {
    const response = await apiClient.get(
      `/rental-templates`,
    );
    return resourcePage<RentalTemplate>(response.data).data;
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error));
  }
});

export const uploadRentalTemplate = createAsyncThunk<
  RentalTemplate,
  UploadRentalTemplatePayload,
  { rejectValue: string }
>(
  "rentals/uploadTemplate",
  async ({ name, document }, { rejectWithValue }) => {
    try {
      const formData = new FormData();
      formData.append("name", name);
      formData.append("document", document);
      const response = await apiClient.post("/rental-templates", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return unwrapApiResource<RentalTemplate>(response.data);
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);

export const downloadRentalDocument = createAsyncThunk<
  string,
  { contractId: string; kind: "contract" | "inventory" },
  { rejectValue: string }
>(
  "rentals/downloadDocument",
  async ({ contractId, kind }, { rejectWithValue }) => {
    try {
      const response = await apiClient.get<Blob>(
        `/rental-contracts/${contractId}/document`,
        { params: { kind }, responseType: "blob" },
      );
      return saveDownload(
        response,
        kind === "inventory"
          ? "etat-des-lieux-entree.pdf"
          : "contrat-de-bail.pdf",
      );
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);

export const downloadRentalTemplate = createAsyncThunk<
  string,
  { templateId: string },
  { rejectValue: string }
>(
  "rentals/downloadTemplate",
  async ({ templateId }, { rejectWithValue }) => {
    try {
      const response = await apiClient.get<Blob>(
        `/rental-templates/${templateId}/download`,
        { responseType: "blob" },
      );
      return saveDownload(response, "modele-de-bail.pdf");
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);
