"use client";

import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CircleDollarSign,
  FileText,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  scoreDashboardLead,
  type DashboardLead,
  type LeadStatus,
} from "@/data/dashboardLeads";
import type { DashboardProperty } from "@/data/dashboardProperties";

const stages: LeadStatus[] = [
  "Nouveau",
  "Qualifié",
  "À relancer",
  "Converti",
  "Perdu",
];
const formatMoney = (value: number) =>
  `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(value)} FCFA`;

export default function PortfolioIntelligence({
  leads,
  properties,
  leadHref,
}: {
  leads: DashboardLead[];
  properties: DashboardProperty[];
  leadHref: string;
}) {
  const saleProperties = properties.filter(
    (property) => property.operation === "Vente",
  );
  const portfolioValue = saleProperties.reduce(
    (sum, property) => sum + property.price,
    0,
  );
  const rentAssets = saleProperties.filter(
    (property) =>
      property.estimatedMonthlyRent && property.occupancyRate !== undefined,
  );
  const annualRent = rentAssets.reduce(
    (sum, property) =>
      sum +
      ((property.estimatedMonthlyRent ?? 0) *
        12 *
        (property.occupancyRate ?? 0)) /
        100,
    0,
  );
  const estimatedYield =
    portfolioValue > 0 ? (annualRent / portfolioValue) * 100 : 0;
  const qualifiedBudget = leads
    .filter((lead) => lead.status === "Qualifié")
    .reduce((sum, lead) => sum + lead.budget, 0);
  const averageLeadScore = leads.length
    ? Math.round(
        leads.reduce((sum, lead) => sum + scoreDashboardLead(lead), 0) /
          leads.length,
      )
    : 0;
  const maxStageCount = Math.max(
    1,
    ...stages.map(
      (stage) => leads.filter((lead) => lead.status === stage).length,
    ),
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.17em] text-[#a17b35]">
            Intelligence portefeuille
          </p>
          <h2 className="mt-1 text-lg font-bold text-[#193b34]">
            Performance & prévisions
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-[10px] text-[#87928b]">
            Estimations indicatives calculées à partir des données saisies
          </p>
          <Link
            href="/dashboard/rapport"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#dce5dc] bg-white px-3 py-2 text-[10px] font-bold text-[#28675b] hover:bg-[#f5f7f3]"
          >
            <FileText size={13} /> Rapport investisseur
          </Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          icon={CircleDollarSign}
          label="Valeur affichée à la vente"
          value={formatMoney(portfolioValue)}
          note={`${saleProperties.length} biens en vente`}
        />
        <Metric
          icon={TrendingUp}
          label="Loyers annualisés estimés"
          value={formatMoney(annualRent)}
          note={`${rentAssets.length} biens avec données locatives`}
        />
        <Metric
          icon={BarChart3}
          label="Rendement brut indicatif"
          value={
            rentAssets.length
              ? `${estimatedYield.toFixed(1)} %`
              : "À renseigner"
          }
          note="Loyers × occupation ÷ valeur de vente"
        />
        <Metric
          icon={Target}
          label="Budget des prospects qualifiés"
          value={formatMoney(qualifiedBudget)}
          note={`Score moyen des contacts : ${averageLeadScore} / 100`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.05fr_.95fr]">
        <div className="rounded-2xl border border-[#e5eae3] bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#193b34]">
                Entonnoir investisseurs
              </h3>
              <p className="mt-1 text-[11px] text-[#849087]">
                {leads.length} contacts dans le pipeline
              </p>
            </div>
            <Link
              href={leadHref}
              aria-label="Ouvrir le pipeline"
              className="grid size-9 place-items-center rounded-xl bg-[#f2f5f1] text-[#28675b] hover:bg-[#eaf1e9]"
            >
              <ArrowRight size={16} />
            </Link>
          </div>
          <div className="mt-5 space-y-3">
            {stages.map((stage) => {
              const count = leads.filter(
                (lead) => lead.status === stage,
              ).length;
              return (
                <div
                  key={stage}
                  className="grid grid-cols-[88px_1fr_24px] items-center gap-3"
                >
                  <span className="text-[11px] font-medium text-[#68776e]">
                    {stage}
                  </span>
                  <div className="h-2 overflow-hidden rounded-full bg-[#f0f3ee]">
                    <div
                      className="h-full rounded-full bg-[#3e7d6a] transition-all"
                      style={{ width: `${(count / maxStageCount) * 100}%` }}
                    />
                  </div>
                  <span className="text-right text-xs font-bold text-[#193b34]">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="mt-4 border-t border-[#edf0eb] pt-3 text-[10px] leading-5 text-[#929e96]">
            Les budgets sont déclaratifs et ne représentent pas des ventes
            conclues.
          </p>
        </div>

        <div className="rounded-2xl border border-[#e5eae3] bg-white p-5 sm:p-6">
          <div>
            <h3 className="text-sm font-bold text-[#193b34]">
              Demande par destination
            </h3>
            <p className="mt-1 text-[11px] text-[#849087]">
              Répartition des recherches de vos contacts
            </p>
          </div>
          <div className="mt-5 space-y-3">
            {getLocationCounts(leads).map(({ location, count }) => (
              <div
                key={location}
                className="grid grid-cols-[100px_1fr_24px] items-center gap-3"
              >
                <span className="truncate text-[11px] font-medium text-[#68776e]">
                  {location}
                </span>
                <div className="h-2 overflow-hidden rounded-full bg-[#f0f3ee]">
                  <div
                    className="h-full rounded-full bg-[#c39a4e]"
                    style={{
                      width: `${(count / Math.max(1, leads.length)) * 100}%`,
                    }}
                  />
                </div>
                <span className="text-right text-xs font-bold text-[#193b34]">
                  {count}
                </span>
              </div>
            ))}
            {!leads.length && (
              <p className="py-8 text-center text-xs text-[#929e96]">
                Ajoutez des contacts pour visualiser la demande.
              </p>
            )}
          </div>
          <p className="mt-4 border-t border-[#edf0eb] pt-3 text-[10px] leading-5 text-[#929e96]">
            {properties.length} biens référencés ·{" "}
            {leads.length
              ? `${leads.filter((lead) => scoreDashboardLead(lead) >= 70).length} contacts avec un profil complet`
              : "Aucune donnée de contact"}
          </p>
        </div>
      </div>
    </section>
  );
}

function getLocationCounts(leads: DashboardLead[]) {
  const counts = new Map<string, number>();
  for (const lead of leads) {
    const key = lead.location.trim() || "À préciser";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([location, count]) => ({ location, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);
}

function Metric({
  icon: Icon,
  label,
  value,
  note,
}: {
  icon: typeof CircleDollarSign;
  label: string;
  value: string;
  note: string;
}) {
  return (
    <article className="min-w-0 rounded-2xl border border-[#e5eae3] bg-white p-4 sm:p-5">
      <div className="flex items-center gap-2 text-[#a17b35]">
        <Icon size={16} />
        <span className="truncate text-[10px] font-bold uppercase tracking-wide text-[#849087]">
          {label}
        </span>
      </div>
      <p
        className="mt-3 truncate text-lg font-bold text-[#193b34]"
        title={value}
      >
        {value}
      </p>
      <p className="mt-1 truncate text-[10px] text-[#98a39b]">{note}</p>
    </article>
  );
}
