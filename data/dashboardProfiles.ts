
export type DashboardProfile = {
  fullName: string;
  email: string;
  phone: string;
  commune: string;
  agency: string;
  businessId: string;
  searchZones: string;
  paymentPhone: string;
  portfolioDescription: string;
};

const storageKey = "immogest-dashboard-profiles";

export function readDashboardProfile(userId: string | null): DashboardProfile {
  const empty: DashboardProfile = {
    fullName: "",
    email: "",
    phone: "",
    commune: "",
    agency: "",
    businessId: "",
    searchZones: "",
    paymentPhone: "",
    portfolioDescription: "",
  };
  if (typeof window === "undefined") return empty;
  try {
    if (!userId) return empty;
    const saved = JSON.parse(window.localStorage.getItem(storageKey) || "{}") as Record<string, DashboardProfile>;
    return { ...empty, ...saved[userId] };
  } catch {
    return empty;
  }
}

export function saveDashboardProfile(userId: string, profile: DashboardProfile) {
  const saved = JSON.parse(window.localStorage.getItem(storageKey) || "{}") as Record<string, DashboardProfile>;
  window.localStorage.setItem(storageKey, JSON.stringify({ ...saved, [userId]: profile }));
}
