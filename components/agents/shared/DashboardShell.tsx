"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import Navigation from "@/components/agents/shared/Navigation";
import Sidebar, { type WorkspaceRole } from "@/components/agents/shared/Sidebar";
import NotificationProvider from "@/components/agents/notifications/NotificationProvider";

const WorkspaceRoleContext = createContext<WorkspaceRole>("agent");
export const useWorkspaceRole = () => useContext(WorkspaceRoleContext);

function currentWorkspaceUser(): { role: WorkspaceRole; id: string } {
  const fallback = { role: "agent" as WorkspaceRole, id: "anonymous" };
  if (typeof window === "undefined") return fallback;
  try {
    const user = JSON.parse(window.localStorage.getItem("immogest-user") || "null") as { role?: string; id?: string } | null;
    if (user?.id && ["owner", "agent", "broker", "developer", "tenant"].includes(user.role || "")) {
      return { role: user.role as WorkspaceRole, id: user.id };
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export default function DashboardShell({ children }: { children: ReactNode }) {
  const [workspaceUser, setWorkspaceUser] = useState(currentWorkspaceUser);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const syncUser = () => setWorkspaceUser(currentWorkspaceUser());
    window.addEventListener("immogest:auth-changed", syncUser);
    return () => window.removeEventListener("immogest:auth-changed", syncUser);
  }, []);

  const { role } = workspaceUser;

  return (
    <WorkspaceRoleContext.Provider value={role}>
      <NotificationProvider>
      <div className="min-h-screen bg-[#f5f7f3] lg:flex">
        <Sidebar role={role} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)}/>
        <div className="min-w-0 flex-1">
          <Navigation role={role} onMenuClick={() => setMobileOpen(true)}/>
          <main key={workspaceUser.id} className="dashboard-main mx-auto max-w-375 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
      </NotificationProvider>
    </WorkspaceRoleContext.Provider>
  );
}
