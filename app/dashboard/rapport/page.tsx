"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Globe2,
  MapPin,
  Printer,
  TrendingUp,
} from "lucide-react";
import type { DashboardLead } from "@/data/dashboardLeads";
import type { ApiLead } from "@/actions/leads";
import { fetchLeads } from "@/actions/leads";
import { fetchProperties } from "@/actions/properties";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { toDashboardProperty } from "@/data/propertyDisplay";
import { useWorkspaceRole } from "@/components/agents/shared/DashboardShell";
import { readCurrentUser } from "@/data/currentUser";
import OwnerFinancialReport from "./OwnerFinancialReport";

type ReportLanguage = "fr" | "en";

const copy = {
  fr: {
    eyebrow: "Dossier de présentation",
    title: "Synthèse d’investissement immobilier",
    subtitle: "Vue exécutive du portefeuille, du potentiel locatif et de la demande investisseurs.",
    generated: "Généré le",
    print: "Imprimer / Enregistrer en PDF",
    value: "Valeur affichée à la vente",
    annualRent: "Loyers annualisés estimés",
    yield: "Rendement brut indicatif",
    activeInvestors: "Investisseurs actifs",
    qualified: "Profils qualifiés",
    demand: "Demande investisseurs",
    destination: "Destination",
    investors: "Profils",
    opportunities: "Opportunités sélectionnées",
    property: "Bien",
    location: "Localisation",
    price: "Prix affiché",
    rent: "Loyer estimé / mois",
    grossYield: "Rendement brut",
    assumptions: "Hypothèses & limites",
    assumptionsText: "Les rendements sont des estimations brutes calculées à partir des loyers mensuels et taux d’occupation saisis. Ils ne tiennent pas compte des taxes, frais, travaux, vacance réelle ou financement et ne constituent pas une garantie de performance.",
    dataNote: "Document préparé à partir des données enregistrées dans cet espace de travail.",
    noProperties: "Aucun bien dans le portefeuille.",
    noLeads: "Aucun profil investisseur enregistré.",
    fcfa: "FCFA",
    active: "Nouveau, qualifié ou à relancer",
  },
  en: {
    eyebrow: "Investor presentation",
    title: "Real estate investment overview",
    subtitle: "Executive view of the portfolio, estimated rental potential and investor demand.",
    generated: "Generated on",
    print: "Print / Save as PDF",
    value: "Listed sale value",
    annualRent: "Estimated annual rent",
    yield: "Indicative gross yield",
    activeInvestors: "Active investors",
    qualified: "Qualified profiles",
    demand: "Investor demand",
    destination: "Destination",
    investors: "Profiles",
    opportunities: "Selected opportunities",
    property: "Property",
    location: "Location",
    price: "Asking price",
    rent: "Estimated rent / month",
    grossYield: "Gross yield",
    assumptions: "Assumptions & limitations",
    assumptionsText: "Yields are gross estimates based on entered monthly rents and occupancy rates. They exclude taxes, fees, maintenance, actual vacancy and financing, and do not guarantee performance.",
    dataNote: "Prepared from data saved in this workspace.",
    noProperties: "No properties in the portfolio.",
    noLeads: "No investor profiles recorded.",
    fcfa: "XOF",
    active: "New, qualified or follow-up",
  },
} as const;

const formatNumber = (value: number, language: ReportLanguage) =>
  new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-GB", {
    maximumFractionDigits: 0,
  }).format(value);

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

export default function InvestorReportPage() {
  const role = useWorkspaceRole();
  if (role === "owner") return <OwnerFinancialReport />;
  const dispatch = useAppDispatch();
  const [language, setLanguage] = useState<ReportLanguage>("fr");
  const properties = useAppSelector((state) => state.properties.items.map(toDashboardProperty));
  const leads = useAppSelector((state) => state.leads.items.map(mapLead));
  const [generatedAt, setGeneratedAt] = useState("");
  const labels = copy[language];

  useEffect(() => {
    const user = readCurrentUser();
    if (user?.email) {
      void dispatch(fetchProperties({ per_page: 100, workspace: 1 }));
      void dispatch(fetchLeads({ per_page: 100 }));
    }
    const timer = window.setTimeout(
      () => setGeneratedAt(new Date().toISOString()),
      0,
    );
    return () => {
      window.clearTimeout(timer);
    };
  }, [dispatch, role]);

  const figures = useMemo(() => {
    const sales = properties.filter((property) => property.operation === "Vente");
    const valuedAssets = sales.filter(
      (property) => property.estimatedMonthlyRent && property.occupancyRate !== undefined,
    );
    const annualRent = valuedAssets.reduce(
      (sum, property) =>
        sum +
        (property.estimatedMonthlyRent ?? 0) *
          12 *
          (property.occupancyRate ?? 0) /
          100,
      0,
    );
    return {
      saleValue: sales.reduce((sum, property) => sum + property.price, 0),
      annualRent,
      grossYield: sales.length
        ? (annualRent / sales.reduce((sum, property) => sum + property.price, 0)) * 100
        : 0,
      valuedAssets,
    };
  }, [properties]);
  const activeLeads = leads.filter(
    (lead) => lead.status !== "Converti" && lead.status !== "Perdu",
  );
  const qualifiedLeads = leads.filter((lead) => lead.status === "Qualifié");
  const locations = useMemo(() => {
    const counts = new Map<string, number>();
    for (const lead of leads) {
      const location = lead.location.trim() || (language === "fr" ? "À préciser" : "Not specified");
      counts.set(location, (counts.get(location) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [leads, language]);
  const featuredProperties = [...properties]
    .sort((a, b) => (b.estimatedMonthlyRent ?? 0) - (a.estimatedMonthlyRent ?? 0))
    .slice(0, 6);

  return (
    <article className="print-report mx-auto max-w-5xl space-y-6">
      <div className="print-hidden flex flex-wrap items-center justify-between gap-3">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-xs font-semibold text-[#6d7d73] hover:text-[#153a34]">
          <ArrowLeft size={15} /> Tableau de bord
        </Link>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="report-language">Langue du rapport</label>
          <span className="flex items-center gap-2 rounded-xl border border-[#e2e9e1] bg-white px-3 py-2.5 text-xs font-semibold text-[#36584d]">
            <Globe2 size={15} />
            <select id="report-language" value={language} onChange={(event) => setLanguage(event.target.value as ReportLanguage)} className="bg-transparent outline-none">
              <option value="fr">Français</option>
              <option value="en">English</option>
            </select>
          </span>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl bg-[#153a34] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#24584e]">
            <Printer size={15} /> {labels.print}
          </button>
        </div>
      </div>

      <header className="rounded-3xl bg-[#153a34] p-6 text-white sm:p-10">
        <div className="flex items-start justify-between gap-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#f4c66a]">{labels.eyebrow}</p>
            <h1 className="mt-3 max-w-2xl text-2xl font-bold leading-tight sm:text-4xl">{labels.title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-white/70">{labels.subtitle}</p>
          </div>
          <span className="print-hidden hidden size-12 shrink-0 place-items-center rounded-2xl bg-white/10 text-[#f4c66a] sm:grid"><TrendingUp size={23} /></span>
        </div>
        <p className="mt-7 text-[11px] text-white/55">
          {labels.generated}{" "}
          {generatedAt
            ? new Intl.DateTimeFormat(language === "fr" ? "fr-FR" : "en-GB", {
                year: "numeric",
                month: "long",
                day: "numeric",
              }).format(new Date(generatedAt))
            : "—"}
        </p>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ReportMetric label={labels.value} value={`${formatNumber(figures.saleValue, language)} ${labels.fcfa}`} detail={`${properties.filter((property) => property.operation === "Vente").length} ${language === "fr" ? "biens en vente" : "properties for sale"}`} />
        <ReportMetric label={labels.annualRent} value={`${formatNumber(figures.annualRent, language)} ${labels.fcfa}`} detail={`${figures.valuedAssets.length} ${language === "fr" ? "estimations documentées" : "documented estimates"}`} />
        <ReportMetric label={labels.yield} value={figures.valuedAssets.length ? `${figures.grossYield.toFixed(1)} %` : "—"} detail={language === "fr" ? "Occupation prise en compte" : "Occupancy adjusted"} />
        <ReportMetric label={labels.activeInvestors} value={String(activeLeads.length)} detail={`${qualifiedLeads.length} ${labels.qualified.toLocaleLowerCase()}`} />
      </section>

      <section className="grid gap-5 md:grid-cols-[.8fr_1.2fr]">
        <div className="rounded-2xl border border-[#e5eae3] bg-white p-5 sm:p-6">
          <h2 className="text-base font-bold text-[#193b34]">{labels.demand}</h2>
          <div className="mt-4 divide-y divide-[#edf0eb]">
            {locations.map(([location, count]) => (
              <div key={location} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span className="flex items-center gap-2 text-[#64736a]"><MapPin size={14} className="text-[#a17b35]" />{location}</span>
                <b className="text-[#193b34]">{count}</b>
              </div>
            ))}
            {!locations.length && <p className="py-5 text-xs text-[#849087]">{labels.noLeads}</p>}
          </div>
          <p className="mt-3 text-[10px] font-semibold uppercase tracking-wide text-[#98a39b]">{labels.destination} · {labels.investors}</p>
        </div>

        <div className="rounded-2xl border border-[#e5eae3] bg-white p-5 sm:p-6">
          <h2 className="text-base font-bold text-[#193b34]">{labels.opportunities}</h2>
          <div className="mt-4 overflow-x-auto">
            {featuredProperties.length ? (
              <table className="w-full min-w-[560px] text-left text-xs">
                <thead className="border-b border-[#e9eee8] text-[10px] uppercase tracking-wide text-[#87928b]">
                  <tr><th className="pb-3 pr-3">{labels.property}</th><th className="pb-3 pr-3">{labels.location}</th><th className="pb-3 pr-3">{labels.price}</th><th className="pb-3">{labels.grossYield}</th></tr>
                </thead>
                <tbody className="divide-y divide-[#edf0eb]">
                  {featuredProperties.map((property) => {
                    const yieldRate =
                      property.operation === "Vente" &&
                      property.estimatedMonthlyRent &&
                      property.occupancyRate !== undefined
                        ? ((property.estimatedMonthlyRent * 12 * property.occupancyRate) /
                            (property.price * 100)) *
                          100
                        : undefined;
                    return (
                      <tr key={property.id}>
                        <td className="py-3 pr-3 font-semibold text-[#193b34]">
                          {property.title}
                          {property.estimatedMonthlyRent && <span className="mt-1 block font-normal text-[#87928b]">{labels.rent}: {formatNumber(property.estimatedMonthlyRent, language)} {labels.fcfa}</span>}
                        </td>
                        <td className="py-3 pr-3 text-[#68776e]">{property.neighborhood}, {property.location}</td>
                        <td className="py-3 pr-3 whitespace-nowrap text-[#68776e]">{formatNumber(property.price, language)} {labels.fcfa}</td>
                        <td className="py-3 font-bold text-[#28675b]">{yieldRate !== undefined ? `${yieldRate.toFixed(1)} %` : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <p className="py-8 text-xs text-[#849087]">{labels.noProperties}</p>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[#e9dfc9] bg-[#fffaf0] p-5 sm:p-6">
        <h2 className="text-sm font-bold text-[#6f5c36]">{labels.assumptions}</h2>
        <p className="mt-2 text-xs leading-5 text-[#78653e]">{labels.assumptionsText}</p>
        <p className="mt-3 text-[10px] text-[#9a8865]">{labels.dataNote}</p>
      </section>
    </article>
  );
}

function ReportMetric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <article className="rounded-2xl border border-[#e5eae3] bg-white p-4 sm:p-5">
      <p className="text-[10px] font-bold uppercase tracking-wide text-[#849087]">{label}</p>
      <p className="mt-3 break-words text-lg font-bold text-[#193b34] sm:text-xl">{value}</p>
      <p className="mt-1 text-[10px] text-[#98a39b]">{detail}</p>
    </article>
  );
}
