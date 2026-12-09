"use client";

import RentalWorkspace from "@/components/agents/rentals/RentalWorkspace";
import { useWorkspaceRole } from "@/components/agents/shared/DashboardShell";

export default function AgentRentalContractsPage() {
  const role = useWorkspaceRole();
  return <RentalWorkspace role={role === "broker" ? "broker" : "agent"} />;
}
