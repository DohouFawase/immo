import type { DashboardProperty } from "@/data/dashboardProperties";
import type { DashboardLead } from "@/data/dashboardLeads";

export type MatchedProperty = {
  id: string;
  title: string;
  category: string;
  operation: "Vente" | "Location";
  location: string;
  price: number;
  period?: string;
  image?: string;
  estimatedMonthlyRent?: number;
  occupancyRate?: number;
  source: "Base de données";
};

export type PropertyMatch = {
  property: MatchedProperty;
  score: number;
  reasons: string[];
};

const objectiveCriteria: Partial<
  Record<
    string,
    {
      operation?: DashboardLead["operation"];
      category?: string;
      matches?: (property: MatchedProperty) => boolean;
    }
  >
> = {
  "Investissement locatif": {
    matches: (property) =>
      property.operation === "Location" ||
      (property.operation === "Vente" && property.estimatedMonthlyRent !== undefined),
  },
  "Résidence principale": { operation: "Vente" },
  "Résidence secondaire": { operation: "Vente" },
  "Terrain / développement": { category: "Parcelle" },
};

function mapProperties(properties: DashboardProperty[]): MatchedProperty[] {
  return properties.map((property) => ({
    id: property.id,
    title: property.title,
    category: property.category,
    operation: property.operation,
    location: `${property.neighborhood}, ${property.location}`,
    price: property.price,
    period: property.period,
    image: property.photos[0],
    estimatedMonthlyRent: property.estimatedMonthlyRent,
    occupancyRate: property.occupancyRate,
    source: "Base de données" as const,
  }));
}

export function matchProperties(lead: DashboardLead, records: DashboardProperty[]): PropertyMatch[] {
  const properties = mapProperties(records);
  return properties
    .map((property) => {
      let totalWeight = 0;
      let earned = 0;
      const reasons: string[] = [];

      if (lead.location.trim()) {
        totalWeight += 35;
        if (property.location.toLocaleLowerCase().includes(lead.location.trim().toLocaleLowerCase())) {
          earned += 35;
          reasons.push("Localisation souhaitée");
        }
      }

      if (lead.budget > 0) {
        totalWeight += 35;
        if (property.price <= lead.budget) {
          earned += 35;
          reasons.push("Dans le budget");
        }
      }

      if (lead.operation !== "Indifférent") {
        totalWeight += 20;
        if (property.operation === lead.operation) {
          earned += 20;
          reasons.push("Type d’opération");
        }
      }

      if (lead.category && lead.category !== "Indifférent") {
        totalWeight += 10;
        if (property.category === lead.category) {
          earned += 10;
          reasons.push("Type de bien");
        }
      }

      const objective = objectiveCriteria[lead.objective];
      if (objective) {
        totalWeight += 15;
        if (
          objective.matches?.(property) ??
            ((!objective.operation || property.operation === objective.operation) &&
              (!objective.category || property.category === objective.category))
        ) {
          earned += 15;
          reasons.push("Cohérent avec l’objectif");
        }
      }

      return {
        property,
        score: totalWeight ? Math.round((earned / totalWeight) * 100) : 0,
        reasons,
      };
    })
    .filter((match) => match.score > 0)
    .sort((a, b) => b.score - a.score || a.property.price - b.property.price);
}
