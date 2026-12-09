export type LeadStatus =
  | "Nouveau"
  | "Qualifié"
  | "À relancer"
  | "Converti"
  | "Perdu";

export type DashboardLead = {
  id: string;
  name: string;
  email: string;
  phone: string;
  investorCountry?: string;
  preferredLanguage?: string;
  source: string;
  budget: number;
  location: string;
  operation: "Vente" | "Location" | "Indifférent";
  category: string;
  objective: string;
  status: LeadStatus;
  assignedTo: string;
  followUpAt: string;
  createdAt: string;
};

export function scoreDashboardLead(lead: DashboardLead): number {
  let score = 0;
  if (lead.email || lead.phone) score += 25;
  if (lead.budget > 0) score += 20;
  if (lead.location.trim()) score += 20;
  if (lead.operation !== "Indifférent") score += 15;
  if (lead.category && lead.category !== "Indifférent") score += 10;
  if (lead.objective && lead.objective !== "À définir") score += 10;
  return score;
}
