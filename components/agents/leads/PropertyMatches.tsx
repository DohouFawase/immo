"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, MapPin, Sparkles } from "lucide-react";
import type { DashboardLead } from "@/data/dashboardLeads";
import type { ApiLead } from "@/actions/leads";
import { fetchLeads } from "@/actions/leads";
import { fetchProperties } from "@/actions/properties";
import { matchProperties } from "@/data/propertyMatching";
import { toDashboardProperty } from "@/data/propertyDisplay";
import { useWorkspaceRole } from "@/components/agents/shared/DashboardShell";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { readCurrentUser } from "@/data/currentUser";

const formatPrice = (price: number) => new Intl.NumberFormat("fr-FR").format(price);

export default function PropertyMatches() {
  const role = useWorkspaceRole();
  const dispatch = useAppDispatch();
  const leads = useAppSelector((state) => state.leads.items.map(mapLead));
  const properties = useAppSelector((state) => state.properties.items.map(toDashboardProperty));
  const [selectedId, setSelectedId] = useState("");
  const error = useAppSelector((state) => state.properties.error || state.leads.error);

  useEffect(() => {
    const user = readCurrentUser();
    if (!user?.email) return;
    void dispatch(fetchLeads({ per_page: 100 }));
    void dispatch(fetchProperties({ per_page: 100 }));
  }, [dispatch, role]);

  useEffect(() => {
    if (!leads.some((lead) => lead.id === selectedId)) setSelectedId(leads[0]?.id ?? "");
  }, [leads, selectedId]);

  const selectedLead = leads.find((lead) => lead.id === selectedId);
  const matches = useMemo(
    () => (selectedLead ? matchProperties(selectedLead, properties) : []),
    [selectedLead, properties],
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link href="/dashboard" className="inline-flex items-center gap-2 text-xs font-semibold text-[#6d7d73] hover:text-[#153a34]">
        <ArrowLeft size={15} /> Retour au tableau de bord
      </Link>
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e4eae2] bg-white p-5 sm:flex-row sm:items-center sm:p-7">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.17em] text-[#a17b35]">Recommandations immobilières</p>
          <h1 className="mt-1 text-2xl font-bold text-[#193b34]">Biens correspondants</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#77857c]">
            Classement transparent selon le budget, la localisation, le type d’opération et le bien recherché.
          </p>
        </div>
        {leads.length > 0 && (
          <label className="block text-xs font-bold text-[#52645a]">
            Contact
            <select value={selectedId} onChange={(event) => setSelectedId(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#e2e9e1] bg-[#fbfcfa] px-3 py-2.5 text-sm font-medium text-[#193b34] sm:min-w-56">
              {leads.map((lead) => <option key={lead.id} value={lead.id}>{lead.name}</option>)}
            </select>
          </label>
        )}
      </header>

      <p className="rounded-xl border border-[#e9dfc9] bg-[#fffaf0] px-4 py-3 text-xs leading-5 text-[#78653e]">
        Recommandations calculées à partir des contacts et des biens enregistrés dans la base.
      </p>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{error}</p>}

      {!leads.length ? (
        <section className="rounded-2xl border border-dashed border-[#d9e2d9] bg-white px-5 py-14 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#f2f5f1] text-[#50796b]"><Sparkles size={24} /></span>
          <h2 className="mt-4 text-lg font-bold text-[#193b34]">Ajoutez d’abord un contact</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#849087]">Les recommandations utilisent les critères de recherche enregistrés sur chaque prospect.</p>
          <Link href={role === "broker" ? "/dashboard/prospects" : "/dashboard/clients"} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#153a34] px-4 py-3 text-xs font-bold text-white">Créer un contact <Sparkles size={15} /></Link>
        </section>
      ) : !matches.length ? (
        <section className="rounded-2xl border border-[#e5eae3] bg-white px-5 py-14 text-center">
          <h2 className="text-base font-bold text-[#193b34]">Aucun bien correspondant pour le moment</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#849087]">Essayez d’élargir le budget ou la localisation, ou ajoutez des biens à votre portefeuille.</p>
          <Link href="/dashboard/biens/nouveau" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#153a34] px-4 py-3 text-xs font-bold text-white">Ajouter un bien <Sparkles size={15} /></Link>
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {matches.map(({ property, score, reasons }) => (
            <article key={property.id} className="overflow-hidden rounded-2xl border border-[#e5eae3] bg-white">
              <div className="relative h-48 bg-[#e9eee8] bg-cover bg-center" style={property.image ? { backgroundImage: `url('${property.image}')` } : undefined}>
                <span className="absolute right-3 top-3 rounded-full bg-[#153a34]/90 px-3 py-1.5 text-xs font-bold text-white">{score}% correspondant</span>
              </div>
              <div className="p-5">
                <span className="text-[10px] font-bold uppercase tracking-wide text-[#a17b35]">{property.category} · {property.operation}</span>
                <h2 className="mt-1 font-bold text-[#193b34]">{property.title}</h2>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-[#829087]"><MapPin size={14} />{property.location}</p>
                <p className="mt-3 text-lg font-bold text-[#153a34]">{formatPrice(property.price)} <span className="text-xs font-semibold text-[#78867e]">FCFA{property.period ? ` / ${property.period}` : ""}</span></p>
                {property.operation === "Vente" &&
                  property.estimatedMonthlyRent &&
                  property.occupancyRate !== undefined && (
                    <p className="mt-1 text-[11px] font-semibold text-[#28675b]">
                      Rendement brut estimé :{" "}
                      {(
                        ((property.estimatedMonthlyRent * 12 * property.occupancyRate) /
                          (property.price * 100)) *
                        100
                      ).toFixed(1)}{" "}
                      % · occupation {property.occupancyRate} %
                    </p>
                  )}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {reasons.map((reason) => <span key={reason} className="rounded-full bg-[#eff4ee] px-2.5 py-1 text-[10px] font-semibold text-[#52685d]">{reason}</span>)}
                </div>
                <p className="mt-4 border-t border-[#edf0eb] pt-3 text-[10px] font-semibold text-[#87928b]">{property.source}</p>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}

function mapLead(lead: ApiLead): DashboardLead {
  return {
    id: lead.id,
    name: lead.name,
    email: lead.email || "",
    phone: lead.phone || "",
    investorCountry: lead.investor_country || "",
    preferredLanguage: lead.preferred_language || "Français",
    source: lead.source || "Autre",
    budget: Number(lead.budget || 0),
    location: lead.location || "",
    operation: lead.operation,
    category: lead.category,
    objective: lead.objective || "À qualifier",
    status: lead.status,
    assignedTo: lead.assigned_to || "",
    followUpAt: lead.follow_up_at || "",
    createdAt: lead.created_at,
  };
}
