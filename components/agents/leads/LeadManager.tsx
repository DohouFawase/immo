"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  CalendarClock,
  CirclePlus,
  Download,
  Search,
  Users,
} from "lucide-react";
import { useWorkspaceRole } from "@/components/agents/shared/DashboardShell";
import {
  scoreDashboardLead,
  type DashboardLead,
  type LeadStatus,
} from "@/data/dashboardLeads";
import { leadSchema } from "@/schemas/lead.schema";
import type { LeadFormValues } from "@/types/lead";
import {
  createLead as createLeadAction,
  fetchLeads,
  updateLead as updateLeadAction,
} from "@/actions/leads";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { readCurrentUser } from "@/data/currentUser";

const statuses: LeadStatus[] = [
  "Nouveau",
  "Qualifié",
  "À relancer",
  "Converti",
  "Perdu",
];
const fieldClass =
  "mt-1.5 w-full rounded-xl border border-[#e2e9e1] bg-[#fbfcfa] px-3 py-2.5 text-sm text-[#193b34] outline-none focus:border-[#8eac9a]";
const formatBudget = (value: number) =>
  `${new Intl.NumberFormat("fr-FR").format(value)} FCFA`;

export default function LeadManager() {
  const role = useWorkspaceRole();
  const dispatch = useAppDispatch();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Tous");
  const [formOpen, setFormOpen] = useState(false);
  const [error, setError] = useState("");
  const [syncError, setSyncError] = useState("");
  const serverLeads = useAppSelector((state) => state.leads.items);
  const contactFormRef = useRef<HTMLFormElement>(null);
  const contactForm = useForm<LeadFormValues>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      investorCountry: "",
      preferredLanguage: "Français",
      source: "Autre",
      budget: "",
      location: "",
      operation: "Indifférent",
      category: "Indifférent",
      objective: "À définir",
      assignedTo: "",
      followUpAt: "",
    },
  });
  const mappedServerLeads = useMemo(
    () =>
      serverLeads.map(
        (lead): DashboardLead => ({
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
        }),
      ),
    [serverLeads],
  );
  const allLeads = mappedServerLeads;

  useEffect(() => {
    const user = readCurrentUser();
    if (!user?.email) return;
    const params = { per_page: 100 };
    void dispatch(fetchLeads(params));
    const refreshTimer = window.setInterval(
      () => void dispatch(fetchLeads(params)),
      15000,
    );
    return () => {
      window.clearInterval(refreshTimer);
    };
  }, [dispatch, role]);

  const filteredLeads = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return allLeads
      .filter((lead) => {
        const matchesSearch =
          !query ||
          [lead.name, lead.email, lead.phone, lead.location]
            .join(" ")
            .toLocaleLowerCase()
            .includes(query);
        return (
          matchesSearch &&
          (statusFilter === "Tous" || lead.status === statusFilter)
        );
      })
      .sort((a, b) => scoreDashboardLead(b) - scoreDashboardLead(a));
  }, [allLeads, search, statusFilter]);

  const exportCsv = () => {
    const columns = [
      "Nom",
      "Email",
      "Téléphone",
      "Pays de résidence",
      "Langue préférée",
      "Statut",
      "Budget FCFA",
      "Localisation",
      "Opération",
      "Type de bien",
      "Objectif",
      "Source",
      "Responsable",
      "Date de relance",
      "Score",
    ];
    const cell = (value: string | number) => {
      const text = String(value);
      const safe = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
      return `"${safe.replaceAll('"', '""')}"`;
    };
    const rows = allLeads.map((lead) =>
      [
        lead.name,
        lead.email,
        lead.phone,
        lead.investorCountry ?? "",
        lead.preferredLanguage ?? "",
        lead.status,
        lead.budget,
        lead.location,
        lead.operation,
        lead.category,
        lead.objective,
        lead.source,
        lead.assignedTo,
        lead.followUpAt,
        scoreDashboardLead(lead),
      ]
        .map(cell)
        .join(";"),
    );
    const blob = new Blob(
      ["\uFEFF", [columns.map(cell).join(";"), ...rows].join("\r\n")],
      {
        type: "text/csv;charset=utf-8",
      },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "immogest-pipeline-investisseurs.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const handleCreate = contactForm.handleSubmit(
    async (values) => {
      setError("");
      const budget = Number(values.budget);
      if (!Number.isFinite(budget) || budget <= 0) {
        setError("Indiquez un budget supérieur à zéro.");
        return;
      }

      try {
        await dispatch(
          createLeadAction({
            name: values.name.trim(),
            email: values.email.trim() || null,
            phone: values.phone.trim() || null,
            investor_country: values.investorCountry.trim() || null,
            preferred_language: values.preferredLanguage,
            source: values.source,
            budget,
            location: values.location.trim() || null,
            operation: values.operation,
            category: values.category,
            objective: values.objective,
            status: "Nouveau",
            assigned_to: values.assignedTo.trim() || null,
            follow_up_at: values.followUpAt || null,
          }),
        ).unwrap();
        contactForm.reset();
        setFormOpen(false);
      } catch (caught) {
        setError(
          typeof caught === "string"
            ? caught
            : "Impossible d’enregistrer ce contact sur le serveur.",
        );
      }
    },
    (errors) =>
      setError(
        Object.values(errors)[0]?.message ||
          "Vérifiez les champs du formulaire.",
      ),
  );

  const changeLeadStatus = async (lead: DashboardLead, status: LeadStatus) => {
    setSyncError("");
    try {
      await dispatch(
        updateLeadAction({ id: lead.id, changes: { status } }),
      ).unwrap();
    } catch (caught) {
      setSyncError(
        typeof caught === "string"
          ? caught
          : "Impossible de synchroniser le statut.",
      );
    }
  };

  const title = role === "broker" ? "Mes prospects" : "Mes clients";

  return (
    <div className=" space-y-6">
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e4eae2] bg-white p-5 sm:flex-row sm:items-center sm:p-7">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.17em] text-[#a17b35]">
            CRM immobilier
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#193b34]">{title}</h1>
          <p className="mt-2 text-sm text-[#77857c]">
            Qualifiez les demandes, planifiez les relances et trouvez les biens
            adaptés.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            disabled={!allLeads.length}
            onClick={exportCsv}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#dce5dc] bg-white px-4 py-3 text-xs font-bold text-[#36584d] hover:bg-[#f5f7f3] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={15} /> Exporter CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setError("");
              setFormOpen((open) => !open);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#153a34] px-4 py-3 text-xs font-bold text-white hover:bg-[#24584e]"
          >
            <CirclePlus size={16} className="text-[#f4c66a]" />
            Ajouter un contact
          </button>
        </div>
      </header>

      {syncError && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          {syncError}
        </p>
      )}

      {formOpen && (
        <form
          ref={contactFormRef}
          onSubmit={handleCreate}
          className="space-y-5 rounded-2xl border border-[#e5eae3] bg-white p-5 sm:p-7"
        >
          <div>
            <h2 className="font-bold text-[#193b34]">
              Nouveau contact investisseur
            </h2>
            <p className="mt-1 text-xs text-[#849087]">
              Les critères saisis serviront à classer les biens correspondants.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field
              label="Nom complet"
              error={contactForm.formState.errors.name?.message}
            >
              <input
                className={fieldClass}
                {...contactForm.register("name")}
                maxLength={100}
              />
            </Field>
            <Field
              label="E-mail"
              error={contactForm.formState.errors.email?.message}
            >
              <input
                className={fieldClass}
                {...contactForm.register("email")}
                type="email"
                maxLength={150}
              />
            </Field>
            <Field
              label="Téléphone / WhatsApp"
              error={contactForm.formState.errors.phone?.message}
            >
              <input
                className={fieldClass}
                {...contactForm.register("phone")}
                type="tel"
                maxLength={40}
                placeholder="Ex. +229 01 00 00 00 00"
              />
            </Field>
            <Field
              label="Pays de résidence"
              error={contactForm.formState.errors.investorCountry?.message}
            >
              <input
                className={fieldClass}
                {...contactForm.register("investorCountry")}
                maxLength={80}
                placeholder="Ex. France"
              />
            </Field>
            <Field
              label="Langue de contact"
              error={contactForm.formState.errors.preferredLanguage?.message}
            >
              <select
                className={fieldClass}
                {...contactForm.register("preferredLanguage")}
              >
                <option>Français</option>
                <option>English</option>
                <option>Autre</option>
              </select>
            </Field>
            <Field
              label="Budget maximum (FCFA)"
              error={contactForm.formState.errors.budget?.message}
            >
              <input
                className={fieldClass}
                {...contactForm.register("budget")}
                type="number"
                min="1"
              />
            </Field>
            <Field
              label="Ville ou quartier recherché"
              error={contactForm.formState.errors.location?.message}
            >
              <input
                className={fieldClass}
                {...contactForm.register("location")}
                maxLength={100}
                placeholder="Ex. Cotonou"
              />
            </Field>
            <Field
              label="Opération"
              error={contactForm.formState.errors.operation?.message}
            >
              <select
                className={fieldClass}
                {...contactForm.register("operation")}
              >
                <option>Indifférent</option>
                <option>Vente</option>
                <option>Location</option>
              </select>
            </Field>
            <Field
              label="Type de bien"
              error={contactForm.formState.errors.category?.message}
            >
              <select
                className={fieldClass}
                {...contactForm.register("category")}
              >
                <option>Indifférent</option>
                <option>Maison</option>
                <option>Appartement</option>
                <option>Chambre</option>
                <option>Parcelle</option>
              </select>
            </Field>
            <Field
              label="Objectif"
              error={contactForm.formState.errors.objective?.message}
            >
              <select
                className={fieldClass}
                {...contactForm.register("objective")}
              >
                <option>À définir</option>
                <option>Investissement locatif</option>
                <option>Résidence principale</option>
                <option>Terrain / développement</option>
                <option>Résidence secondaire</option>
              </select>
            </Field>
            <Field
              label="Source du contact"
              error={contactForm.formState.errors.source?.message}
            >
              <select
                className={fieldClass}
                {...contactForm.register("source")}
              >
                <option>Site web</option>
                <option>Recommandation</option>
                <option>Réseaux sociaux</option>
                <option>Salon immobilier</option>
                <option>Autre</option>
              </select>
            </Field>
            <Field
              label="Responsable du suivi"
              error={contactForm.formState.errors.assignedTo?.message}
            >
              <input
                className={fieldClass}
                {...contactForm.register("assignedTo")}
                maxLength={100}
                placeholder="Nom du conseiller"
              />
            </Field>
            <Field
              label="Date de relance"
              error={contactForm.formState.errors.followUpAt?.message}
            >
              <input
                className={fieldClass}
                {...contactForm.register("followUpAt")}
                type="date"
              />
            </Field>
          </div>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="flex flex-col-reverse justify-end gap-3 border-t border-[#edf0eb] pt-4 sm:flex-row">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-[#dce5dc] px-5 py-3 text-xs font-bold text-[#53645a]"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#153a34] px-5 py-3 text-xs font-bold text-white"
            >
              Enregistrer le contact
            </button>
          </div>
        </form>
      )}

      <section className="rounded-2xl border border-[#e5eae3] bg-white p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-[#193b34]">
              Pipeline commercial
            </h2>
            <p className="mt-1 text-xs text-[#849087]">
              {filteredLeads.length} contact
              {filteredLeads.length === 1 ? "" : "s"} affiché
              {filteredLeads.length === 1 ? "" : "s"}
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative">
              <span className="sr-only">Rechercher des contacts</span>
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#89958d]"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Nom, e-mail, ville…"
                className={`${fieldClass} mt-0 pl-9 sm:w-56`}
              />
            </label>
            <label>
              <span className="sr-only">Filtrer par statut</span>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className={`${fieldClass} mt-0 sm:w-40`}
              >
                <option>Tous</option>
                {statuses.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {filteredLeads.length === 0 ? (
          <div className="mt-6 flex min-h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-[#dce5dc] bg-[#fbfcfa] px-5 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-white text-[#8a9b8f]">
              <Users size={21} />
            </span>
            <h3 className="mt-4 text-sm font-bold text-[#52645a]">
              {allLeads.length
                ? "Aucun contact pour ces filtres"
                : "Votre pipeline est prêt"}
            </h3>
            <p className="mt-2 max-w-md text-xs leading-5 text-[#929e96]">
              {allLeads.length
                ? "Modifiez la recherche ou le statut sélectionné."
                : "Ajoutez un investisseur pour enregistrer ses critères et organiser son suivi."}
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {filteredLeads.map((lead) => (
              <article
                key={lead.id}
                className="grid gap-4 rounded-2xl border border-[#edf0eb] p-4 sm:grid-cols-[1fr_auto] sm:items-center sm:p-5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-[#193b34]">{lead.name}</h3>
                    <span className="rounded-full bg-[#f1f5f0] px-2.5 py-1 text-[10px] font-bold text-[#52685d]">
                      {lead.status}
                    </span>
                  </div>
                  <p className="mt-1 break-all text-xs text-[#78867e]">
                    {[lead.email, lead.phone].filter(Boolean).join(" · ") ||
                      "Aucune coordonnée"}
                  </p>
                  {(lead.email || lead.phone) && (
                    <div className="mt-2 flex gap-3 text-[11px] font-semibold">
                      {lead.email && (
                        <a
                          href={`mailto:${encodeURIComponent(lead.email)}`}
                          className="text-[#28675b] hover:underline"
                        >
                          E-mail
                        </a>
                      )}
                      {lead.phone && (
                        <a
                          href={`tel:${encodeURIComponent(lead.phone)}`}
                          className="text-[#28675b] hover:underline"
                        >
                          Appeler
                        </a>
                      )}
                    </div>
                  )}
                  <p className="mt-3 text-xs leading-5 text-[#64736a]">
                    {formatBudget(lead.budget)} ·{" "}
                    {[lead.category, lead.operation, lead.location]
                      .filter((item) => item && item !== "Indifférent")
                      .join(" · ") || "Critères à préciser"}
                  </p>
                  <p className="mt-1 text-[11px] text-[#87928b]">
                    {lead.objective} · {lead.source}
                    {lead.assignedTo
                      ? ` · Responsable : ${lead.assignedTo}`
                      : ""}
                    {lead.investorCountry
                      ? ` · Depuis : ${lead.investorCountry}`
                      : ""}
                    {lead.preferredLanguage
                      ? ` · ${lead.preferredLanguage}`
                      : ""}
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <div
                      role="meter"
                      aria-label={`Qualité du profil de ${lead.name}`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={scoreDashboardLead(lead)}
                      className="h-1.5 w-28 overflow-hidden rounded-full bg-[#edf0eb]"
                    >
                      <div
                        className="h-full rounded-full bg-[#3e7d6a]"
                        style={{ width: `${scoreDashboardLead(lead)}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-[#78867e]">
                      Profil {scoreDashboardLead(lead)} / 100
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  {lead.followUpAt && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-[#78867e]">
                      <CalendarClock size={14} />
                      {new Date(
                        `${lead.followUpAt}T12:00:00`,
                      ).toLocaleDateString("fr-FR")}
                    </span>
                  )}
                  <label>
                    <span className="sr-only">Statut de {lead.name}</span>
                    <select
                      value={lead.status}
                      onChange={(event) =>
                        void changeLeadStatus(
                          lead,
                          event.target.value as LeadStatus,
                        )
                      }
                      className="rounded-xl border border-[#e2e9e1] bg-white px-2.5 py-2 text-xs font-semibold text-[#36584d] outline-none"
                    >
                      {statuses.map((status) => (
                        <option key={status}>{status}</option>
                      ))}
                    </select>
                  </label>
                  <Link
                    href={`/dashboard/correspondances?lead=${encodeURIComponent(lead.id)}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#eaf1e9] px-3 py-2 text-xs font-bold text-[#28675b] hover:bg-[#dce9dc]"
                  >
                    Biens adaptés <ArrowRight size={13} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-xs font-bold text-[#52645a]">
      {label}
      {children}
      {error && (
        <span
          role="alert"
          className="mt-1 block text-xs font-medium text-red-600"
        >
          {error}
        </span>
      )}
    </label>
  );
}
