import type { ApiProperty } from "@/actions/properties";
import type { DashboardProperty } from "@/data/dashboardProperties";
import type { Listing } from "@/data/listings";

export function toDashboardProperty(property: ApiProperty): DashboardProperty {
  return {
    id: property.id,
    title: property.title,
    category: property.category as DashboardProperty["category"],
    operation: property.operation,
    location: property.commune,
    neighborhood: property.neighborhood,
    price: Number(property.price),
    period: property.period || undefined,
    area: Number(property.area),
    bedrooms: property.bedrooms ?? undefined,
    availableRooms: property.available_rooms ?? undefined,
    livingRooms: property.living_rooms ?? undefined,
    bathrooms: property.bathrooms ?? undefined,
    toilets: property.toilets ?? undefined,
    roomKind: property.room_kind || undefined,
    sanitary: property.sanitary || undefined,
    entrance: property.entrance || undefined,
    kitchen: property.kitchen || undefined,
    furnished: property.furnished ?? undefined,
    fenced: property.fenced,
    landTitle: property.land_title || undefined,
    subdivision: property.subdivision || undefined,
    access: property.access || undefined,
    utilities: property.utilities || [],
    description: property.description || "",
    photos: (property.photos || []).map((photo) => photo.url),
    agentName: property.agent_name || "",
    agentPhone: property.agent_phone || "",
    createdAt: property.created_at,
    estimatedMonthlyRent: property.estimated_monthly_rent ?? undefined,
    occupancyRate: property.occupancy_rate ?? undefined,
    status: property.status,
    owner_id: property.owner_id,
    agent_id: property.agent_id,
    ownerApprovedAt: property.owner_approved_at,
    agentApprovedAt: property.agent_approved_at,
    reviewNote: property.review_note,
  };
}

export function toListing(property: ApiProperty): Listing {
  const category = property.category as DashboardProperty["category"];
  const photos = (property.photos || []).map((photo) => photo.url);
  return {
    id: property.id,
    category: `${category}s` as Listing["category"],
    title: property.title,
    description: property.description || "",
    agentName: property.agent_name || "",
    agentPhone: property.agent_phone || "",
    location: `${property.neighborhood}, ${property.commune}`,
    price: Number(property.price),
    period: property.period ? `/ ${property.period}` : undefined,
    area: Number(property.area),
    bedrooms: property.bedrooms ?? undefined,
    bathrooms: property.bathrooms ?? undefined,
    furnished: property.furnished ?? undefined,
    access: property.access || undefined,
    utilities: property.utilities || [],
    image: photos[0] || "",
    photos,
    roomKind: property.room_kind || undefined,
    availableRooms: property.available_rooms ?? undefined,
    sanitary: property.sanitary || undefined,
    entrance: property.entrance || undefined,
    kitchen: property.kitchen || undefined,
    livingRooms: property.living_rooms ?? undefined,
    toilets: property.toilets ?? undefined,
    independentEntry: property.entrance
      ? property.entrance.toLocaleLowerCase().includes("indépendante")
      : undefined,
    fenced: property.fenced,
  };
}
