"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, Menu, Plus } from "lucide-react";
import { readDashboardProfile } from "@/data/dashboardProfiles";
import { useNotifications } from "@/components/agents/notifications/NotificationProvider";
import type { WorkspaceRole } from "@/components/agents/shared/Sidebar";
import { readCurrentUser } from "@/data/currentUser";

type NavigationProps = {
  role: WorkspaceRole;
  onMenuClick: () => void;
};

export default function Navigation({
  role,
  onMenuClick,
}: NavigationProps) {
  const [connectedName, setConnectedName] = useState("");
  const { unreadCount } = useNotifications();

  useEffect(() => {
    const updateName = () => setConnectedName(readDashboardProfile(readCurrentUser()?.id ?? null).fullName.trim());
    updateName();
    window.addEventListener("immogest:profile-updated", updateName);
    window.addEventListener("immogest:auth-changed", updateName);
    return () => {
      window.removeEventListener("immogest:profile-updated", updateName);
      window.removeEventListener("immogest:auth-changed", updateName);
    };
  }, [role]);

  const initials = connectedName
    ? connectedName.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("")
    : "IM";

  return (
    <header className="dashboard-navigation sticky top-0 z-30 flex h-19 items-center justify-between border-b border-[#e8ede7] bg-white/95 px-4 backdrop-blur sm:px-7">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Ouvrir le menu"
          className="grid size-10 shrink-0 place-items-center rounded-xl border border-[#e7ebe5] text-[#36584d] hover:bg-[#f5f7f3] lg:hidden"
        >
          <Menu size={19} />
        </button>
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[.15em] text-[#9aa69f]">
            Tableau de bord
          </p>
          <h1 className="truncate text-sm font-bold text-[#193b34] sm:text-base">
            Espace professionnel
          </h1>
        </div>
      </div>
      <div className="flex items-center gap-2 sm:gap-3">
        <Link
          href="/dashboard/notifications"
          aria-label="Notifications"
          className="relative grid size-10 shrink-0 place-items-center rounded-xl text-[#64736a] hover:bg-[#f5f7f3]"
        >
          <Bell size={18} />
          {unreadCount > 0 && <span className="absolute right-0 top-0 grid min-h-4 min-w-4 place-items-center rounded-full bg-[#c95243] px-1 text-[9px] font-bold text-white">{unreadCount > 99 ? "99+" : unreadCount}</span>}
        </Link>
        {role !== "tenant" && (
          <Link
            href="/dashboard/biens/nouveau"
            className="hidden items-center gap-2 rounded-xl bg-[#153a34] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#24584e] sm:inline-flex"
          >
            <Plus size={15} className="text-[#f4c66a]" />
            Ajouter un bien
          </Link>
        )}
        <Link href="/dashboard/profil" className="flex min-w-0 items-center gap-2 rounded-xl p-1.5 transition hover:bg-[#f5f7f3]" aria-label={`Profil de ${connectedName || "la personne connectée"}`}>
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#eaf1e9] text-xs font-bold text-[#28675b]">{initials}</span>
          <span className="hidden min-w-0 text-left md:block"><span className="block max-w-28 truncate text-[11px] font-bold text-[#193b34]">{connectedName || "Mon profil"}</span><span className="block text-[9px] text-[#849087]">{role === "owner" ? "Propriétaire" : role === "tenant" ? "Locataire" : role === "developer" ? "Promoteur" : role === "broker" ? "Démarcheur" : "Agent immobilier"}</span></span>
        </Link>
      </div>
    </header>
  );
}
