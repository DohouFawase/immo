"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Check, Clock3, MapPin, X } from "lucide-react";
import { fetchVisits, updateVisit, type ApiVisit, type VisitStatus } from "@/actions/visits";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { readCurrentUser } from "@/data/currentUser";
import { useWorkspaceRole } from "@/components/agents/shared/DashboardShell";

const statusLabels: Record<VisitStatus, string> = {
  requested: "Demandée",
  scheduled: "Planifiée",
  confirmed: "Confirmée",
  completed: "Terminée",
  cancelled: "Annulée",
};
const dateTime = (value: string) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short" }).format(new Date(value));

export default function VisitsManager() {
  const dispatch = useAppDispatch();
  const role = useWorkspaceRole();
  const visits = useAppSelector((state) => state.visits.items);
  const status = useAppSelector((state) => state.visits.status);
  const error = useAppSelector((state) => state.visits.error);
  const [actionError, setActionError] = useState("");
  const user = readCurrentUser();

  useEffect(() => {
    if (user?.email) void dispatch(fetchVisits({ per_page: 100 }));
  }, [dispatch, role, user?.email]);

  const orderedVisits = useMemo(() => [...visits].sort((a, b) => Date.parse(a.scheduled_at) - Date.parse(b.scheduled_at)), [visits]);

  const changeStatus = async (visit: ApiVisit, next: VisitStatus) => {
    setActionError("");
    try {
      await dispatch(updateVisit({ id: visit.id, changes: { status: next } })).unwrap();
    } catch (caught) {
      setActionError(typeof caught === "string" ? caught : "Impossible de mettre à jour cette visite.");
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link href="/dashboard" className="inline-flex items-center gap-2 text-xs font-semibold text-[#6d7d73] hover:text-[#153a34]">← Tableau de bord</Link>
      <header className="rounded-2xl border border-[#e4eae2] bg-white p-5 sm:p-7">
        <p className="text-[10px] font-bold uppercase tracking-[.17em] text-[#a17b35]">Rendez-vous</p>
        <h1 className="mt-1 text-2xl font-bold text-[#193b34]">Visites</h1>
        <p className="mt-2 text-sm text-[#77857c]">Consultez les demandes, confirmez un créneau ou annulez une visite.</p>
      </header>
      {(error || actionError) && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{actionError || error}</p>}
      {status === "loading" && !visits.length && <p className="rounded-xl bg-white p-5 text-sm text-[#77857c]">Chargement des visites…</p>}
      {!visits.length && status !== "loading" ? (
        <section className="rounded-2xl border border-dashed border-[#d9e2d9] bg-white px-5 py-14 text-center">
          <CalendarDays className="mx-auto text-[#50796b]" size={26}/>
          <h2 className="mt-4 text-lg font-bold text-[#193b34]">Aucune visite enregistrée</h2>
          <p className="mt-2 text-sm text-[#849087]">Les demandes de visite sur vos annonces apparaîtront ici.</p>
          <Link href="/biens" className="mt-4 inline-block text-xs font-bold text-[#28675b]">Parcourir les biens</Link>
        </section>
      ) : (
        <div className="space-y-3">
          {orderedVisits.map((visit) => (
            <article key={visit.id} className="flex flex-col gap-4 rounded-2xl border border-[#e5eae3] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2 className="font-bold text-[#193b34]">{visit.property?.title || "Bien immobilier"}</h2>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-[#829087]"><MapPin size={13}/>{visit.property ? `${visit.property.neighborhood}, ${visit.property.commune}` : "Adresse non disponible"}</p>
                <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-[#52685d]"><Clock3 size={13}/>{dateTime(visit.scheduled_at)}</p>
                {(visit.visitor_name || visit.visitor_email || visit.visitor_phone) && <p className="mt-1 text-xs text-[#829087]">{visit.visitor_name || "Visiteur"}{visit.visitor_email ? ` · ${visit.visitor_email}` : ""}{visit.visitor_phone ? ` · ${visit.visitor_phone}` : ""}</p>}
                {visit.notes && <p className="mt-2 text-xs leading-5 text-[#77857c]">{visit.notes}</p>}
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#f1f5f0] px-3 py-1.5 text-[10px] font-bold text-[#52685d]">{statusLabels[visit.status]}</span>
                {(role === "owner" || role === "agent" || role === "developer") && ["requested", "scheduled"].includes(visit.status) && <button type="button" onClick={() => void changeStatus(visit, "confirmed")} className="inline-flex items-center gap-1 rounded-lg bg-[#153a34] px-3 py-2 text-[10px] font-bold text-white"><Check size={13}/>Confirmer</button>}
                {(role === "owner" || role === "agent" || role === "broker" || role === "developer") && ["requested", "scheduled", "confirmed"].includes(visit.status) && <button type="button" onClick={() => void changeStatus(visit, "cancelled")} className="inline-flex items-center gap-1 rounded-lg border border-[#eadbd7] px-3 py-2 text-[10px] font-bold text-[#8b5147]"><X size={13}/>Annuler</button>}
                {visit.status === "confirmed" && (role === "owner" || role === "agent") && <button type="button" onClick={() => void changeStatus(visit, "completed")} className="rounded-lg border border-[#dce5dc] px-3 py-2 text-[10px] font-bold text-[#36584d]">Marquer terminée</button>}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
