"use client";

import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";
import Navigation from "@/components/agents/shared/Navigation";
import Sidebar, { type WorkspaceRole } from "@/components/agents/shared/Sidebar";
import NotificationProvider from "@/components/agents/notifications/NotificationProvider";

const WorkspaceRoleContext = createContext<WorkspaceRole>("agent");
export const useWorkspaceRole = () => useContext(WorkspaceRoleContext);

function initialWorkspaceRole(): WorkspaceRole {
  if (typeof window === "undefined") return "agent";
  try {
    const role = (JSON.parse(window.localStorage.getItem("immogest-user") || "null") as { role?: string } | null)?.role;
    if (["owner", "agent", "broker", "developer", "tenant"].includes(role || "")) return role as WorkspaceRole;
  } catch {
    // Use the default dashboard when no local account is available.
  }
  return "agent";
}

export default function DashboardShell({ children }: { children: ReactNode }) {
  const [role] = useState<WorkspaceRole>(initialWorkspaceRole);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <WorkspaceRoleContext.Provider value={role}>
      <NotificationProvider>
      <div className="min-h-screen bg-[#f5f7f3] lg:flex">
        <Sidebar role={role} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)}/>
        <div className="min-w-0 flex-1">
          <Navigation role={role} onMenuClick={() => setMobileOpen(true)}/>
          <main className="dashboard-main mx-auto max-w-[1500px] p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
      </NotificationProvider>
    </WorkspaceRoleContext.Provider>
  );
}
