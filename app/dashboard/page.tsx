"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CirclePlus,
  Coins,
  Database,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import { useWorkspaceRole } from "@/components/agents/shared/DashboardShell";
import type { WorkspaceRole } from "@/components/agents/shared/Sidebar";
import PortfolioIntelligence from "@/components/agents/dashboard/PortfolioIntelligence";
import type { DashboardLead } from "@/data/dashboardLeads";
import { toDashboardProperty } from "@/data/propertyDisplay";
import { fetchLeads, type ApiLead } from "@/actions/leads";
import { fetchProperties } from "@/actions/properties";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchVisits } from "@/actions/visits";
import { readCurrentUser } from "@/data/currentUser";

export default function DashboardPage() {
  const role = useWorkspaceRole();
  const dispatch = useAppDispatch();
  const leads = useAppSelector((state) => state.leads.items.map(mapLead));
  const properties = useAppSelector((state) => state.properties.items.map(toDashboardProperty));
  const visits = useAppSelector((state) => state.visits.items);
  const visitError = useAppSelector((state) => state.visits.error);
  const [today, setToday] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(
      () => setToday(new Date().toISOString().slice(0, 10)),
      0,
    );
    const user = readCurrentUser();
    if (user?.email) {
      void dispatch(fetchLeads({ per_page: 100 }));
      void dispatch(fetchProperties({ per_page: 100 }));
      void dispatch(fetchVisits({ per_page: 100 }));
    }
    return () => window.clearTimeout(timer);
  }, [dispatch, role]);

  const dueFollowUps = useMemo(() => {
    return leads.filter(
      (lead) =>
        lead.followUpAt &&
        lead.followUpAt <= today &&
        lead.status !== "Converti" &&
        lead.status !== "Perdu",
    );
  }, [leads, today]);
  const leadHref = role === "broker" ? "/dashboard/prospects" : "/dashboard/clients";
  const nextVisits = visits
    .filter((visit) => !["cancelled", "completed"].includes(visit.status) && Date.parse(visit.scheduled_at) >= Date.now())
    .sort((a, b) => Date.parse(a.scheduled_at) - Date.parse(b.scheduled_at))
    .slice(0, 3);
  const stats = [
    {
      label: role === "broker" ? "Biens confiés" : "Portefeuille",
      value: String(properties.length),
      icon: Building2,
      href: "/dashboard/biens",
      note: "biens enregistrés dans la base",
    },
    {
      label: role === "broker" ? "Prospects" : "Clients",
      value: String(leads.filter((lead) => lead.status !== "Converti" && lead.status !== "Perdu").length),
      icon: Users,
      href: leadHref,
      note: "dossiers actifs",
    },
    {
      label: "À relancer",
      value: String(dueFollowUps.length),
      icon: CalendarClock,
      href: leadHref,
      note: "relances arrivées à échéance",
    },
    {
      label: "Qualifiés",
      value: String(leads.filter((lead) => lead.status === "Qualifié").length),
      icon: Target,
      href: leadHref,
      note: "contacts prêts à avancer",
    },
  ];

  if (role === "tenant") {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="rounded-2xl bg-[#153a34] p-6 text-white sm:p-8">
          <p className="text-[10px] font-bold uppercase tracking-[.17em] text-[#f4c66a]">Espace locataire</p>
          <h1 className="mt-2 text-2xl font-bold">Vos locations et vos loyers</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-white/70">Retrouvez vos contrats, les prochaines échéances et les paiements adressés directement au propriétaire.</p>
        </header>
        <Link href="/dashboard/loyers" className="flex items-center justify-between rounded-2xl border border-[#e5eae3] bg-white p-5 font-bold text-[#193b34] hover:bg-[#f8faf7]">
          Consulter mes loyers, échéances et cautions <ArrowRight size={18} />
        </Link>
        <VisitOverview visits={nextVisits} error={visitError} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Welcome role={role} />
      <VisitOverview visits={nextVisits} error={visitError} />
      {role === "broker" && (
        <section className="flex items-start gap-3 rounded-2xl border border-[#e9dfc9] bg-[#fffaf0] p-4 text-sm text-[#6f5c36]">
          <Coins size={18} className="mt-0.5 shrink-0 text-[#a17b35]" />
          <p>
            <b>Espace démarcheur.</b> Suivez les biens qui vous sont confiés,
            vos prospects et vos commissions. Les montants seront affichés
            lorsqu’ils seront reliés à votre compte.
          </p>
        </section>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, href, note }) => (
          <a
            key={label}
            href={href}
            className="flex items-center gap-4 rounded-2xl border border-[#e5eae3] bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-sm"
          >
            <span className="grid size-12 place-items-center rounded-2xl bg-[#eaf1e9] text-[#28675b]">
              <Icon size={21} />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-semibold text-[#7b8980]">
                {label}
              </span>
              <span className="mt-1 block text-2xl font-bold text-[#193b34]">
                {value}
              </span>
              <span className="text-[11px] text-[#95a098]">{note}</span>
            </span>
            <ArrowRight size={16} className="ml-auto text-[#aab5ad]" />
          </a>
        ))}
      </div>
      <PortfolioIntelligence leads={leads} properties={properties} leadHref={leadHref} />
      <div className="grid gap-6 xl:grid-cols-[1.35fr_.65fr]">
        <section
          id="activite"
          className="rounded-2xl border border-[#e5eae3] bg-white p-5 sm:p-6"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#193b34]">
                Activité commerciale
              </h2>
              <p className="mt-1 text-xs text-[#849087]">
                Contacts et prochaines actions
              </p>
            </div>
            <Link href={leadHref} className="text-xs font-bold text-[#28675b] hover:text-[#153a34]">Voir le pipeline <ArrowRight size={13} className="inline" /></Link>
          </div>
          {leads.length ? (
            <div className="mt-5 divide-y divide-[#edf0eb]">
              {leads.slice(0, 5).map((lead) => (
                <div key={lead.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#193b34]">{lead.name}</p>
                    <p className="mt-1 truncate text-xs text-[#849087]">{lead.location || "Localisation à préciser"} · {lead.objective}</p>
                  </div>
                  <span className="flex items-center gap-2">
                    <span className="rounded-full bg-[#f1f5f0] px-2.5 py-1 text-[10px] font-bold text-[#52685d]">{lead.status}</span>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-5 flex min-h-[180px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#dce5dc] bg-[#fbfcfa] px-5 text-center">
              <span className="grid size-11 place-items-center rounded-full bg-white text-[#8a9b8f]"><Database size={20} /></span>
              <p className="mt-3 text-sm font-semibold text-[#52645a]">Aucun contact à suivre</p>
              <p className="mt-1 max-w-sm text-xs leading-5 text-[#929e96]">Ajoutez un prospect ou un client pour organiser les relances et les opportunités.</p>
              <Link href={leadHref} className="mt-3 text-xs font-bold text-[#28675b]">Ouvrir le pipeline <ArrowRight size={13} className="inline" /></Link>
            </div>
          )}
        </section>
        <section className="rounded-2xl bg-[#153a34] p-5 text-white sm:p-6">
          <span className="grid size-11 place-items-center rounded-xl bg-white/10 text-[#f4c66a]">
            <Sparkles size={21} />
          </span>
          <h2 className="mt-5 text-lg font-bold">Correspondances de biens</h2>
          <p className="mt-2 text-sm leading-6 text-white/70">
            Comparez les critères de vos contacts avec les annonces enregistrées dans la base.
          </p>
          <Link href="/dashboard/correspondances" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#f4c66a] px-4 py-3 text-xs font-bold text-[#193b34] hover:bg-[#ffda87]">
            Voir les correspondances <ArrowRight size={15} />
          </Link>
          {dueFollowUps.length > 0 && (
            <p className="mt-4 border-t border-white/15 pt-4 text-xs text-white/75">
              {dueFollowUps.length} relance{dueFollowUps.length > 1 ? "s" : ""} à effectuer
            </p>
          )}
        </section>
      </div>
      <section aria-label="Actions rapides" className="grid gap-3 sm:grid-cols-3">
        <QuickAction href={leadHref} icon={Users} title="Ajouter un investisseur" text="Qualifier sa demande et planifier le suivi" />
        <QuickAction href="/dashboard/biens/nouveau" icon={Building2} title="Enrichir le portefeuille" text="Ajouter un bien et ses données locatives" />
        <QuickAction href="/dashboard/correspondances" icon={Sparkles} title="Lancer un matching" text="Comparer les profils aux opportunités" />
      </section>
      <p className="text-center text-[11px] leading-5 text-[#98a39b]">
        Les informations affichées proviennent de la base de données.
      </p>
    </div>
  );
}

function Welcome({ role }: { role: WorkspaceRole }) {
  return (
    <section className="flex flex-col justify-between gap-5 rounded-2xl border border-[#e4eae2] bg-white p-5 sm:flex-row sm:items-center sm:p-7">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[.17em] text-[#a17b35]">
          Espace{" "}
          {role === "agent"
            ? "agent immobilier"
            : role === "broker"
              ? "démarcheur immobilier"
              : "propriétaire"}
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#193b34] sm:text-3xl">
          Bienvenue dans votre tableau de bord
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#77857c]">
          Pilotez votre portefeuille, vos investisseurs, vos opportunités et
          vos prochaines actions depuis un espace professionnel.
        </p>
      </div>
      <Link
        href="/dashboard/biens/nouveau"
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#153a34] px-4 py-3 text-xs font-bold text-white hover:bg-[#24584e]"
      >
        <CirclePlus size={15} className="text-[#f4c66a]" />
        Déposer un bien
      </Link>
    </section>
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

function VisitOverview({ visits, error }: { visits: import("@/actions/visits").ApiVisit[]; error: string | null }) {
  return (
    <section className="rounded-2xl border border-[#e5eae3] bg-white p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#a17b35]">Agenda</p><h2 className="mt-1 text-lg font-bold text-[#193b34]">Prochaines visites</h2></div>
        <Link href="/dashboard/visites" className="text-xs font-bold text-[#28675b]">Toutes les visites <ArrowRight size={13} className="inline"/></Link>
      </div>
      {error && <p role="alert" className="mt-3 text-xs text-red-700">{error}</p>}
      {!visits.length ? <p className="mt-4 rounded-xl bg-[#f7f9f6] p-4 text-xs text-[#849087]">Aucune prochaine visite enregistrée.</p> : <div className="mt-4 divide-y divide-[#edf0eb]">{visits.map((visit) => <div key={visit.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-semibold text-[#193b34]">{visit.property?.title || "Bien immobilier"}</p><p className="mt-1 text-xs text-[#849087]">{visit.visitor_name || "Visiteur"} · {visit.property ? `${visit.property.neighborhood}, ${visit.property.commune}` : "Lieu à préciser"}</p></div><time className="text-xs font-semibold text-[#52685d]">{new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(visit.scheduled_at))}</time></div>)}</div>}
    </section>
  );
}

function QuickAction({
  href,
  icon: Icon,
  title,
  text,
}: {
  href: string;
  icon: typeof Users;
  title: string;
  text: string;
}) {
  return (
    <Link href={href} className="group flex items-center gap-3 rounded-2xl border border-[#e5eae3] bg-white p-4 transition hover:-translate-y-0.5 hover:border-[#cbdacb] hover:shadow-sm">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#f2f5f1] text-[#28675b]"><Icon size={18} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-bold text-[#193b34]">{title}</span>
        <span className="mt-1 block text-[10px] leading-4 text-[#849087]">{text}</span>
      </span>
      <ArrowRight size={15} className="shrink-0 text-[#9aa69f] transition group-hover:translate-x-0.5" />
    </Link>
  );
}
