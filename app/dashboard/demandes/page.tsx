"use client";

import { useWorkspaceRole } from "@/components/agents/shared/DashboardShell";
import OwnerApprovalInbox from "@/components/agents/approvals/OwnerApprovalInbox";
import DashboardSectionPage from "@/components/agents/shared/DashboardSectionPage";

export default function DemandesPage() {
  const role = useWorkspaceRole();
  return <>
    {role === "agent" && <OwnerApprovalInbox />}
    <DashboardSectionPage section="demandes" />
  </>;
}
