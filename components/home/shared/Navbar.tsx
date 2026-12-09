"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Building2, ChevronDown, LayoutDashboard, LogOut, Menu, Settings, UserRound, X } from "lucide-react";
import { readCurrentUser } from "@/data/currentUser";
import type { AuthUser } from "@/actions/auth";
import { logoutCurrentUser } from "@/actions/auth";

const navigation = [
  { label: "Tous les biens", href: "/biens" },
  { label: "Acheter", href: "/#acheter" },
  { label: "Louer", href: "/#louer" },
  { label: "Vendre", href: "/#vendre" },
  { label: "Parcelles", href: "/#parcelles" },
  { label: "Chambres", href: "/#chambres" },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    const syncUser = () => setUser(readCurrentUser());
    syncUser();
    window.addEventListener("storage", syncUser);
    window.addEventListener("immogest:auth-changed", syncUser);
    return () => {
      window.removeEventListener("storage", syncUser);
      window.removeEventListener("immogest:auth-changed", syncUser);
    };
  }, []);

  const logout = () => {
    void logoutCurrentUser().finally(() => window.location.assign("/login"));
  };

  const fullName = user ? `${user.name} ${user.last_name}`.trim() : "";
  const roleName = user ? ({ owner: "Propriétaire", agent: "Agent immobilier", broker: "Démarcheur", developer: "Promoteur", tenant: "Locataire" } as const)[user.role] : "";

  return (
    <header className="sticky top-0 z-50 border-b border-[#e8e9e4] bg-[#fbfcfa]/95 backdrop-blur-xl">
      <div className="mx-auto flex h-19 max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">
        <Link href="/" className="group flex shrink-0 items-center gap-3" aria-label="ImmoGest, accueil">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-[#153a34] text-[#f4c66a] shadow-sm transition-transform group-hover:-rotate-3">
            <Building2 size={22} strokeWidth={2.1} />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-(family-name:--font-plus-jakarta-sans) text-[19px] font-bold tracking-[-0.04em] text-[#153a34]">ImmoGest</span>
            <span className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.19em] text-[#87928b]">L’immobilier simplifié</span>
          </span>
        </Link>

        <nav aria-label="Navigation principale" className="hidden items-center gap-0 lg:flex">
          {navigation.map((item) => (
            <Link key={item.label} href={item.href} className="rounded-full px-2 py-2.5 text-xs font-semibold text-[#53615a] transition hover:bg-[#eef2ed] hover:text-[#153a34] xl:px-3">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {user ? (
            <details className="group relative">
              <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-[#e4eae2] bg-white py-1.5 pl-2 pr-3 text-left hover:bg-[#f5f7f3] [&::-webkit-details-marker]:hidden">
                <span className="grid size-9 place-items-center rounded-full bg-[#eaf1e9] text-xs font-bold text-[#28675b]">{fullName.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("")}</span>
                <span className="max-w-32"><span className="block truncate text-xs font-bold text-[#193b34]">{fullName}</span><span className="block text-[10px] text-[#849087]">{roleName}</span></span>
                <ChevronDown size={14} className="text-[#849087] transition group-open:rotate-180" />
              </summary>
              <div className="absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-[#e5eae3] bg-white p-2 shadow-xl">
                <p className="truncate px-3 py-2 text-[11px] text-[#849087]">{user.email}</p>
                <Link href="/dashboard" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#36584d] hover:bg-[#f5f7f3]"><LayoutDashboard size={15}/>Mon tableau de bord</Link>
                <Link href="/dashboard/profil" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#36584d] hover:bg-[#f5f7f3]"><UserRound size={15}/>Mon profil</Link>
                <Link href="/dashboard/parametres" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#36584d] hover:bg-[#f5f7f3]"><Settings size={15}/>Paramètres</Link>
                <button type="button" onClick={logout} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#8b5147] hover:bg-[#fbefec]"><LogOut size={15}/>Déconnexion</button>
              </div>
            </details>
          ) : <Link href="/login" className="rounded-full px-4 py-2.5 text-[13px] font-semibold text-[#153a34] transition hover:bg-[#eef2ed]">Connectez-vous</Link>}
          {user?.role === "tenant" ? null : <Link href={user ? "/dashboard/biens/nouveau" : "/register"} className="group inline-flex items-center gap-2 rounded-full bg-[#153a34] px-5 py-3 text-[13px] font-bold text-white shadow-[0_8px_20px_-10px_rgba(21,58,52,0.8)] transition hover:-translate-y-0.5 hover:bg-[#1d4b42]">
            {user ? "Ajouter un bien" : "Déposer un bien"} <ArrowUpRight size={15} className="text-[#f4c66a] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((open) => !open)}
          aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={mobileOpen}
          className="flex size-11 items-center justify-center rounded-full border border-[#e4e8e2] text-[#153a34] transition hover:bg-[#eef2ed] lg:hidden"
        >
          {mobileOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>

      {mobileOpen && (
        <nav aria-label="Navigation mobile" className="border-t border-[#e8e9e4] bg-[#fbfcfa] px-5 pb-6 pt-3 shadow-lg lg:hidden">
          <div className="mx-auto flex max-w-7xl flex-col">
            {[
              ...navigation,
            ].map((item) => (
              <Link key={item.label} href={item.href} onClick={() => setMobileOpen(false)} className="border-b border-[#edf0eb] py-4 text-[15px] font-semibold text-[#30453b]">
                {item.label}
              </Link>
            ))}
            {user ? <>
              <div className="mt-4 rounded-2xl bg-[#f1f5f0] p-4"><p className="text-sm font-bold text-[#193b34]">{fullName}</p><p className="mt-1 text-xs text-[#78867e]">{user.email} · {roleName}</p></div>
              <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="mt-2 flex items-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold text-[#36584d]"><LayoutDashboard size={17}/>Mon tableau de bord</Link>
              <Link href="/dashboard/profil" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold text-[#36584d]"><UserRound size={17}/>Mon profil</Link>
              <Link href="/dashboard/parametres" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold text-[#36584d]"><Settings size={17}/>Paramètres</Link>
              <button type="button" onClick={logout} className="mt-2 flex items-center justify-center gap-2 rounded-full border border-[#eadbd7] px-5 py-3.5 text-sm font-bold text-[#8b5147]"><LogOut size={16}/>Déconnexion</button>
            </> : <>
              <Link href="/login" onClick={() => setMobileOpen(false)} className="mt-4 flex items-center justify-center rounded-full border border-[#dce4dc] px-5 py-3.5 text-sm font-bold text-[#153a34]">Connectez-vous</Link>
              <Link href="/register" onClick={() => setMobileOpen(false)} className="mt-3 flex items-center justify-center gap-2 rounded-full bg-[#153a34] px-5 py-3.5 text-sm font-bold text-white">Déposer un bien <ArrowUpRight size={16} className="text-[#f4c66a]" /></Link>
            </>}
          </div>
        </nav>
      )}
    </header>
  );
}
