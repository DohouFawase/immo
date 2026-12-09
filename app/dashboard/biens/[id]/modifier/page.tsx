"use client";

import { useParams } from "next/navigation";
import PropertyForm from "@/components/agents/properties/PropertyForm";

export default function EditDashboardPropertyPage() {
  const { id } = useParams<{ id: string }>();

  return <PropertyForm propertyId={id}/>;
}
