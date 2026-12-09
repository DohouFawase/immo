import axios from "axios";

export function getApiErrorMessage(error: unknown): string {
  if (!axios.isAxiosError(error)) {
    return error instanceof Error ? error.message : "Une erreur inattendue est survenue.";
  }

  const responseData = error.response?.data as
    | { message?: string; errors?: Record<string, string[]> }
    | undefined;
  const firstFieldError = Object.values(responseData?.errors ?? {})[0]?.[0];

  return firstFieldError || responseData?.message || error.message || "La requête a échoué.";
}

export function unwrapApiResource<T>(responseData: T | { data: T }): T {
  if (typeof responseData === "object" && responseData !== null && "data" in responseData) {
    return responseData.data as T;
  }

  return responseData as T;
}
