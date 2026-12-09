/* eslint-disable react-hooks/incompatible-library */
/* eslint-disable react-hooks/refs */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent, ReactNode, RefObject } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { readDashboardProfile } from "@/data/dashboardProfiles";
import { readCurrentUser } from "@/data/currentUser";
import { apiFetch } from "@/lib/apiFetch";
import type { WorkspaceRole } from "@/components/agents/shared/Sidebar";
import { rentalTemplateSchema } from "@/schemas/rentalTemplate.schema";
import type { RentalTemplateFormValues } from "@/types/rentalTemplate";
import { rentalContractSchema } from "@/schemas/rentalContract.schema";
import type { RentalContractFormValues } from "@/types/rentalContract";
import { rentalForwardSchema } from "@/schemas/rentalForward.schema";
import type { RentalForwardFormValues } from "@/types/rentalForward";
import { rentalSignatureSchema } from "@/schemas/rentalSignature.schema";
import type { RentalSignatureFormValues } from "@/types/rentalSignature";

const API = (
  process.env.NEXT_PUBLIC_LAND_API_URL || "http://localhost:8000/api"
).replace(/\/$/, "");

type RentalContract = {
  id: string;
  property_id: string;
  leased_space_type?: "entire_home" | "room";
  leased_space_label?: string | null;
  common_areas?: string | null;
  tenant_name: string;
  tenant_email: string;
  tenant_id: string | null;
  agent_id: string | null;
  delivery_route: "direct" | "agent";
  rent_amount: number;
  security_deposit: number;
  starts_at: string;
  ends_at: string;
  payment_plan: string;
  status: string;
  has_contract_document: boolean;
  has_move_in_inventory: boolean;
  tenant_downloaded_at: string | null;
  tenant_inventory_downloaded_at: string | null;
  contract_articles?: ContractArticle[];
  signatures?: {
    signer_role: string;
    signer_name: string;
    signed_at: string;
  }[];
  installments?: { id: string; due_at: string; amount: number; kind: string; status: string }[];
  payments?: { id: string; rental_installment_id: string | null; amount: number; kind: string; method: string | null; status: string; paid_at: string | null }[];
};

type Template = { id: string; name: string; original_name: string };
type Property = {
  id: string;
  title: string;
  operation: string;
  owner_id?: string;
};
type ContractArticle = { title: string; content: string };

const defaultArticles: ContractArticle[] = [
  {
    title: "Désignation du logement",
    content:
      "Le présent bail porte sur un seul logement ou une seule chambre désignée dans les conditions particulières. Les éventuelles parties communes mises à disposition y sont précisées.",
  },
  {
    title: "Durée du bail",
    content:
      "La durée et les dates de prise d’effet et de fin du bail sont celles indiquées dans les conditions particulières ci-dessus.",
  },
  {
    title: "Loyer et paiement",
    content:
      "Le loyer est payable selon le montant, la date d’échéance et le mode de versement convenus dans les conditions particulières.",
  },
  {
    title: "Obligations des parties",
    content:
      "Le bailleur délivre un logement conforme à l’usage convenu. Le locataire paie le loyer, use paisiblement du logement et le restitue dans l’état constaté à l’entrée, sous réserve de l’usure normale.",
  },
];

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ] || character,
  );
}

function printContractPreview(
  details: Record<string, string>,
  articles: ContractArticle[],
) {
  const printWindow = window.open("", "_blank");
  if (!printWindow)
    throw new Error(
      "Autorisez l’ouverture de la fenêtre d’aperçu pour imprimer le projet de bail.",
    );
  const rows = Object.entries(details)
    .map(
      ([label, value]) =>
        `<p><strong>${escapeHtml(label)} :</strong> ${escapeHtml(value || "À compléter")}</p>`,
    )
    .join("");
  const clauses = articles
    .map(
      (article, index) =>
        `<section><h2>Article ${index + 1} — ${escapeHtml(article.title)}</h2><p>${escapeHtml(article.content).replace(/\n/g, "<br>")}</p></section>`,
    )
    .join("");
  printWindow.document.write(
    `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Projet de contrat de bail</title><style>body{font:14px/1.65 Georgia,serif;color:#222;max-width:780px;margin:48px auto;padding:0 24px}h1{text-align:center;font-size:24px}h2{font-size:16px;margin:24px 0 8px}p{white-space:normal}.parties{border:1px solid #aaa;padding:16px;margin:24px 0}.signature{display:grid;grid-template-columns:1fr 1fr;gap:48px;margin-top:64px}.signature div{border-top:1px solid #555;padding-top:8px}@media print{body{margin:18mm auto;padding:0}}</style></head><body><h1>Projet de contrat de bail à usage d’habitation</h1><div class="parties">${rows}</div>${clauses}<div class="signature"><div>Le bailleur — signature</div><div>Le locataire — signature</div></div><script>window.addEventListener('load',()=>window.print())<\/script></body></html>`,
  );
  printWindow.document.close();
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await apiFetch(`${API}${path}`, init);
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const firstError = Object.values(body.errors ?? {}).flat()[0];
    throw new Error(
      String(firstError || body.message || "La requête a échoué."),
    );
  }
  return body as T;
}

function payload<T>(body: { data?: T } | T): T {
  return (body as { data?: T }).data ?? (body as T);
}

function validationMessages(errors: unknown): string[] {
  const messages: string[] = [];
  const visit = (value: unknown) => {
    if (!value || typeof value !== "object") return;
    if ("message" in value && typeof value.message === "string") messages.push(value.message);
    Object.entries(value).forEach(([key, child]) => {
      if (key !== "message" && key !== "ref" && key !== "type") visit(child);
    });
  };
  visit(errors);
  return [...new Set(messages)];
}

export default function RentalWorkspace({ role }: { role: WorkspaceRole }) {
  const [email, setEmail] = useState("");
  const [contracts, setContracts] = useState<RentalContract[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerFullName, setOwnerFullName] = useState("");
  const [contractArticles, setContractArticles] =
    useState<ContractArticle[]>(defaultArticles);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewDetails, setPreviewDetails] = useState<Record<string, string>>(
    {},
  );
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [creatingProperty, setCreatingProperty] = useState(false);
  const [leasedSpaceType, setLeasedSpaceType] = useState<
    "entire_home" | "room"
  >("entire_home");
  const contractForm = useRef<HTMLFormElement>(null);
  const templateFormRef = useRef<HTMLFormElement>(null);
  const templateForm = useForm<RentalTemplateFormValues>({
    resolver: zodResolver(rentalTemplateSchema),
  });
  const rentalForm = useForm<RentalContractFormValues>({
    resolver: zodResolver(rentalContractSchema),
    defaultValues: {
      property_id: "",
      property_title: "",
      property_commune: "",
      property_neighborhood: "",
      property_area: "",
      tenant_name: "",
      tenant_email: "",
      landlord_name: "",
      leased_space_type: "entire_home",
      leased_space_label: "",
      common_areas: "",
      delivery_route: role === "owner" ? "direct" : "agent",
      agent_email: "",
      starts_at: "",
      ends_at: "",
      rent_amount: "",
      security_deposit: "0",
      due_day: "",
      payment_plan: "monthly",
      contract_articles: defaultArticles,
    },
  });

  const load = useCallback(async () => {
    if (!email) return;
    setError("");
    try {
      if (role === "owner") {
        const [contractResponse, templateResponse, propertyResponse] =
          await Promise.all([
            api<{ data: RentalContract[] }>(
              `/rental-contracts`,
            ),
            api<{ data: Template[] }>(
              `/rental-templates`,
            ),
            api<{ data: Property[] }>(
              `/properties?workspace=1`,
            ),
          ]);
        setContracts(contractResponse.data);
        setTemplates(templateResponse.data);
        setProperties(
          propertyResponse.data.filter(
            (property) => property.operation === "Location",
          ),
        );
      } else if (role === "agent" || role === "broker") {
        const contractResponse = await api<{ data: RentalContract[] }>(
          `/rental-contracts`,
        );
        setContracts(contractResponse.data);
        if (ownerEmail) {
          const [templateResponse, propertyResponse] = await Promise.all([
            api<{ data: Template[] }>(
              `/rental-templates`,
            ),
            api<{ data: Property[] }>(
              `/properties?workspace=1`,
            ),
          ]);
          setTemplates(templateResponse.data);
          setProperties(
            propertyResponse.data.filter(
              (property) => property.operation === "Location",
            ),
          );
        } else {
          setTemplates([]);
          setProperties([]);
        }
      } else if (role === "tenant") {
        const response = await api<{ data: RentalContract[] }>(
          `/rental-contracts`,
        );
        setContracts(response.data);
      } else {
        const response = await api<{ data: RentalContract[] }>(
          `/rental-contracts`,
        );
        setContracts(response.data);
      }
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Impossible de charger les baux.",
      );
    }
  }, [email, ownerEmail, role]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const profile = readDashboardProfile(readCurrentUser()?.id ?? null);
      setEmail(profile.email);
      rentalForm.setValue("agent_email", role === "owner" ? "" : profile.email);
      if (role === "owner") {
        setOwnerEmail(profile.email);
        setOwnerFullName(profile.fullName);
        rentalForm.setValue("landlord_name", profile.fullName);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const run = async (operation: () => Promise<void>) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await operation();
      await load();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "L’opération a échoué.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className=" space-y-6">
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e4eae2] bg-white p-5 sm:flex-row sm:items-center sm:p-7">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.17em] text-[#a17b35]">
            Gestion locative
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#193b34]">
            {role === "owner"
              ? "Contrats de location"
              : role === "tenant"
                ? "Mes baux et mes loyers"
                : "Baux à transmettre"}
          </h1>
          <p className="mt-2 text-sm text-[#77857c]">
            Importez, transmettez, consultez et signez les documents de bail
            depuis l’application.
          </p>
        </div>
        <button
          onClick={() => void load()}
          className="rounded-xl border border-[#dce5dc] px-4 py-3 text-xs font-bold text-[#36584d]"
        >
          Actualiser
        </button>
      </header>

      <label className="block rounded-2xl border border-[#e5eae3] bg-white p-5 text-xs font-bold text-[#52645a]">
        Adresse e-mail du compte
        <input
          className="mt-2 w-full rounded-xl border border-[#e2e9e1] bg-[#fbfcfa] px-3.5 py-3 text-sm font-normal"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="vous@exemple.com"
        />
        <span className="mt-2 block font-normal text-[#849087]">
          Utilisée pour retrouver vos contrats et envoyer le code de signature.
        </span>
      </label>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="rounded-xl border border-[#dce8df] bg-[#f5f8f4] p-4 text-sm text-[#28675b]"
        >
          {notice}
        </p>
      )}

      {(role === "owner" || role === "agent" || role === "broker") && (
        <>
          {role !== "owner" && (
            <label className="block rounded-2xl border border-[#e5eae3] bg-white p-5 text-xs font-bold text-[#52645a]">
              Adresse e-mail du bailleur
              <input
                className="mt-2 w-full rounded-xl border border-[#e2e9e1] bg-[#fbfcfa] px-3.5 py-3 text-sm font-normal"
                type="email"
                required
                value={ownerEmail}
                onChange={(event) => setOwnerEmail(event.target.value)}
                placeholder="bailleur@exemple.com"
              />
              <span className="mt-2 block font-normal text-[#849087]">
                Les logements et modèles de bail de cette adresse seront chargés
                pour préparer le contrat.
              </span>
            </label>
          )}
          <section className="rounded-2xl border border-[#e5eae3] bg-white p-5 sm:p-7">
            <h2 className="font-bold text-[#193b34]">
              {role === "owner"
                ? "Importer un modèle de bail"
                : "Importer un modèle pour ce bailleur"}
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#849087]">
              Déposez votre modèle PDF privé. Vous pourrez le réutiliser lors de
              la création d’un bail.
            </p>
            <form
              ref={templateFormRef}
              className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
              onSubmit={templateForm.handleSubmit(
                () => {
                  const formElement = templateFormRef.current;
                  if (!formElement) return;
                  const form = new FormData(formElement);
                  form.set(
                    "owner_email",
                    role === "owner" ? email : ownerEmail,
                  );
                  void run(async () => {
                    await api("/rental-templates", {
                      method: "POST",
                      body: form,
                    });
                    setNotice("Le modèle a été importé.");
                    formElement.reset();
                    templateForm.reset();
                  });
                },
                (errors) =>
                  setError(
                    errors.name?.message ||
                      errors.document?.message ||
                      "Vérifiez les informations du modèle.",
                  ),
              )}
            >
              {validationMessages(templateForm.formState.errors).length > 0 && <ul role="alert" className="sm:col-span-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{validationMessages(templateForm.formState.errors).map((message) => <li key={message}>{message}</li>)}</ul>}
              <input
                {...templateForm.register("name")}
                placeholder="Nom du modèle"
                className="rounded-xl border border-[#e2e9e1] px-3 py-3 text-sm"
              />
              <input
                {...templateForm.register("document")}
                type="file"
                accept="application/pdf,.pdf"
                className="rounded-xl border border-[#e2e9e1] px-3 py-2 text-xs"
              />
              <button
                disabled={busy || !email || (role !== "owner" && !ownerEmail)}
                className="rounded-xl bg-[#153a34] px-4 py-3 text-xs font-bold text-white disabled:opacity-50"
              >
                Importer le PDF
              </button>
            </form>
            {templates.length > 0 && (
              <ul className="mt-4 divide-y divide-[#edf0eb]">
                {templates.map((template) => (
                  <li
                    key={template.id}
                    className="flex items-center justify-between gap-3 py-2 text-xs text-[#52645a]"
                  >
                    <span>
                      {template.name} · {template.original_name}
                    </span>
                    <a
                      className="font-bold text-[#28675b]"
                      href={`${API}/rental-templates/${template.id}/download`}
                    >
                      Télécharger
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-[#e5eae3] bg-white p-5 sm:p-7">
            <h2 className="font-bold text-[#193b34]">
              Préparer un nouveau bail
            </h2>
            <form
              ref={contractForm}
              className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
              onSubmit={rentalForm.handleSubmit(
                () => {
                  const formElement = contractForm.current;
                  if (!formElement) return;
                  const form = new FormData(formElement);
                  form.set(
                    "owner_email",
                    role === "owner" ? email : ownerEmail,
                  );
                  if (role === "agent" || role === "broker") {
                    form.set("delivery_route", "agent");
                    form.set("agent_email", email);
                  }
                  form.set("send", "1");
                  contractArticles.forEach((article, index) => {
                    form.append(
                      `contract_articles[${index}][title]`,
                      article.title,
                    );
                    form.append(
                      `contract_articles[${index}][content]`,
                      article.content,
                    );
                  });
                  void run(async () => {
                    if (String(form.get("property_id")) === "new") {
                      const response = await api<{ data: Property } | Property>(
                        "/properties",
                        {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            owner_email: role === "owner" ? email : ownerEmail,
                            agent_email: role === "owner" ? undefined : email,
                            submitted_by_email: email,
                            title: form.get("property_title"),
                            category: "Maison",
                            operation: "Location",
                            commune: form.get("property_commune"),
                            neighborhood: form.get("property_neighborhood"),
                            price: Number(form.get("rent_amount")),
                            period: "mois",
                            area: Number(form.get("property_area")),
                            status: "pending_review",
                          }),
                        },
                      );
                      form.set("property_id", payload(response).id);
                    }
                    await api("/rental-contracts", {
                      method: "POST",
                      body: form,
                    });
                    setNotice(
                      "Le bail a été transmis selon le parcours choisi.",
                    );
                    formElement.reset();
                    setContractArticles(defaultArticles);
                    rentalForm.reset({
                      property_id: "",
                      property_title: "",
                      property_commune: "",
                      property_neighborhood: "",
                      property_area: "",
                      tenant_name: "",
                      tenant_email: "",
                      landlord_name: ownerFullName,
                      leased_space_type: "entire_home",
                      leased_space_label: "",
                      common_areas: "",
                      delivery_route: role === "owner" ? "direct" : "agent",
                      agent_email: "",
                      starts_at: "",
                      ends_at: "",
                      rent_amount: "",
                      security_deposit: "0",
                      due_day: "",
                      payment_plan: "monthly",
                      contract_articles: defaultArticles,
                    });
                    setLeasedSpaceType("entire_home");
                    setPreviewOpen(false);
                    setCreatingProperty(false);
                  });
                },
                (errors) => {
                  const firstError = Object.values(errors).find(Boolean);
                  setError(
                    firstError?.message || "Vérifiez les informations du bail.",
                  );
                },
              )}
            >
              {validationMessages(rentalForm.formState.errors).length > 0 && <ul role="alert" className="sm:col-span-2 lg:col-span-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{validationMessages(rentalForm.formState.errors).map((message) => <li key={message}>{message}</li>)}</ul>}
              <label className="block text-[11px] font-bold text-[#64736a]">
                Bien ou immeuble concerné · un seul par bail
                <select
                  {...rentalForm.register("property_id", {
                    onChange: (event) =>
                      setCreatingProperty(event.target.value === "new"),
                  })}
                  className={`${control} mt-1`}
                >
                  <option value="">Choisir un bien</option>
                  {properties.map((property) => (
                    <option key={property.id} value={property.id}>
                      {property.title}
                    </option>
                  ))}
                  <option value="new">Ajouter un logement</option>
                </select>
              </label>
              {creatingProperty && (
                <>
                  <input
                    {...rentalForm.register("property_title")}
                    placeholder="Titre du logement"
                    className={control}
                  />
                  <input
                    {...rentalForm.register("property_commune")}
                    placeholder="Commune"
                    className={control}
                  />
                  <input
                    {...rentalForm.register("property_neighborhood")}
                    placeholder="Quartier"
                    className={control}
                  />
                  <input
                    {...rentalForm.register("property_area")}
                    type="number"
                    min="1"
                    placeholder="Superficie (m²)"
                    className={control}
                  />
                  {rentalForm.formState.errors.property_title && (
                    <p role="alert" className="text-xs text-red-600">
                      {rentalForm.formState.errors.property_title.message}
                    </p>
                  )}
                </>
              )}
              <input
                {...rentalForm.register("tenant_name")}
                placeholder="Nom complet du locataire"
                className={control}
              />
              <input
                {...rentalForm.register("tenant_email")}
                type="email"
                placeholder="E-mail du locataire"
                className={control}
              />
              <label className="block text-[11px] font-bold text-[#64736a]">
                Nom complet du bailleur
                <input
                  {...rentalForm.register("landlord_name", {
                    onChange: (event) => setOwnerFullName(event.target.value),
                  })}
                  maxLength={255}
                  value={ownerFullName}
                  placeholder="Nom du bailleur"
                  className={`${control} mt-1`}
                />
              </label>
              <SelectField
                label="Partie louée"
                name="leased_space_type"
                required
                value={leasedSpaceType}
                registration={rentalForm.register("leased_space_type", {
                  onChange: (event) =>
                    setLeasedSpaceType(
                      event.target.value as "entire_home" | "room",
                    ),
                })}
              >
                <option value="entire_home">Logement entier</option>
                <option value="room">Une chambre</option>
              </SelectField>
              {leasedSpaceType === "room" && (
                <>
                  <input
                    {...rentalForm.register("leased_space_label")}
                    maxLength={255}
                    placeholder="Chambre louée (ex. chambre 2, étage)"
                    className={control}
                  />
                  <textarea
                    {...rentalForm.register("common_areas")}
                    maxLength={2000}
                    rows={2}
                    placeholder="Parties communes accessibles (ex. cuisine, cour, sanitaires)"
                    className={control}
                  />
                </>
              )}
              {role === "owner" ? (
                <>
                  <SelectField
                    label="Transmission"
                    name="delivery_route"
                    registration={rentalForm.register("delivery_route")}
                  >
                    <option value="direct">Directement au locataire</option>
                    <option value="agent">Par un agent / démarcheur</option>
                  </SelectField>
                  <input
                    {...rentalForm.register("agent_email")}
                    type="email"
                    placeholder="E-mail de l’agent (si choisi)"
                    className={control}
                  />
                </>
              ) : (
                <p className="rounded-xl bg-[#f5f8f4] p-3 text-xs leading-5 text-[#52645a]">
                  Le contrat sera associé à ce bailleur et à votre compte
                  d’agent. Vous pourrez le vérifier puis le transmettre au
                  locataire.
                </p>
              )}
              <input
                {...rentalForm.register("starts_at")}
                type="date"
                aria-label="Début du bail"
                className={control}
              />
              <input
                {...rentalForm.register("ends_at")}
                type="date"
                aria-label="Fin du bail"
                className={control}
              />
              <input
                {...rentalForm.register("rent_amount")}
                type="number"
                min="1"
                placeholder="Loyer mensuel (FCFA)"
                className={control}
              />
              <input
                {...rentalForm.register("security_deposit")}
                type="number"
                min="0"
                placeholder="Caution (maximum 3 mois)"
                className={control}
              />
              <input
                {...rentalForm.register("due_day")}
                type="number"
                min="1"
                max="31"
                placeholder="Jour d’échéance mensuelle"
                className={control}
              />
              <SelectField
                label="Mode de versement"
                name="payment_plan"
                registration={rentalForm.register("payment_plan")}
              >
                <option value="monthly">Une fois par mois</option>
                <option value="installments">En plusieurs tranches</option>
                <option value="daily_contributions">
                  Petites contributions quotidiennes
                </option>
              </SelectField>
              <p className="rounded-xl bg-[#f5f8f4] p-3 text-xs leading-5 text-[#52645a] sm:col-span-2 lg:col-span-3">
                Les modèles PDF importés restent disponibles comme référence. Le
                projet ci-dessous est composé avec les articles que vous rédigez
                ; imprimez son aperçu en PDF, puis joignez ce PDF final pour
                signature.
              </p>
              <ContractArticleEditor
                articles={contractArticles}
                onChange={(articles) => {
                  setContractArticles(articles);
                  rentalForm.setValue("contract_articles", articles, {
                    shouldValidate: true,
                  });
                }}
              />
              <button
                type="button"
                onClick={() => {
                  const form = contractForm.current;
                  if (!form) {
                    setError(
                      "Le formulaire du bail n’est pas disponible. Rechargez la page et réessayez.",
                    );
                    return;
                  }
                  setError("");
                  const values = new FormData(form);
                  const selectedProperty =
                    String(values.get("property_id")) === "new"
                      ? `${values.get("property_title") || "Logement à renseigner"}, ${values.get("property_neighborhood") || "quartier à renseigner"}, ${values.get("property_commune") || "commune à renseigner"} (${values.get("property_area") || "superficie à renseigner"} m²)`
                      : form.querySelector<HTMLSelectElement>(
                          'select[name="property_id"]',
                        )?.selectedOptions[0]?.textContent ||
                        "Bien à sélectionner";
                  const leasedType = values.get("leased_space_type");
                  const roomLabel = String(
                    values.get("leased_space_label") || "Chambre à désigner",
                  );
                  const roomCommonAreas = String(
                    values.get("common_areas") || "",
                  );
                  const rentAmount = String(values.get("rent_amount") || "");
                  const depositAmount = String(
                    values.get("security_deposit") || "",
                  );
                  const paymentPlan = values.get("payment_plan");
                  setPreviewDetails({
                    Bailleur:
                      ownerFullName.trim() || "Nom du bailleur à renseigner",
                    "E-mail du bailleur":
                      (role === "owner" ? email : ownerEmail).trim() ||
                      "Adresse du bailleur à renseigner",
                    Locataire: String(
                      values.get("tenant_name") ||
                        "Nom du locataire à renseigner",
                    ),
                    "E-mail du locataire": String(
                      values.get("tenant_email") ||
                        "Adresse du locataire à renseigner",
                    ),
                    Logement:
                      leasedType === "room"
                        ? `${selectedProperty} — chambre : ${roomLabel}`
                        : `${selectedProperty} — logement entier`,
                    ...(leasedType === "room" && roomCommonAreas
                      ? { "Parties communes": roomCommonAreas }
                      : {}),
                    "Date de début": String(
                      values.get("starts_at") || "À renseigner",
                    ),
                    "Date de fin": String(
                      values.get("ends_at") || "À renseigner",
                    ),
                    "Loyer mensuel": rentAmount
                      ? `${Number(rentAmount).toLocaleString("fr-FR")} FCFA`
                      : "Montant à renseigner",
                    Caution: depositAmount
                      ? `${Number(depositAmount).toLocaleString("fr-FR")} FCFA`
                      : "Montant à renseigner",
                    "Jour d’échéance": String(
                      values.get("due_day") || "À renseigner",
                    ),
                    "Mode de paiement":
                      paymentPlan === "daily_contributions"
                        ? "Contributions quotidiennes"
                        : paymentPlan === "installments"
                          ? "Paiement en plusieurs tranches"
                          : "Paiement mensuel",
                  });
                  setPreviewOpen(true);
                }}
                className="rounded-xl border border-[#dce5dc] px-4 py-3 text-xs font-bold text-[#36584d]"
              >
                Prévisualiser le contrat
              </button>
              <input
                {...rentalForm.register("contract_document")}
                type="file"
                accept="application/pdf,.pdf"
                className={`${control} sm:col-span-2`}
              />
              <input
                {...rentalForm.register("move_in_inventory")}
                type="file"
                accept="application/pdf,.pdf,image/jpeg,image/png"
                className={`${control} sm:col-span-2`}
              />
              <p className="text-[11px] leading-5 text-[#849087] sm:col-span-2 lg:col-span-3">
                Prévisualisez puis imprimez le projet en PDF depuis la fenêtre
                d’aperçu. Ajoutez le PDF final et l’état des lieux d’entrée ici
                ; le locataire devra les télécharger avant de signer.
              </p>
              <button
                disabled={
                  busy || !email || (role !== "owner" && !ownerEmail.trim())
                }
                className="rounded-xl bg-[#153a34] px-5 py-3 text-xs font-bold text-white disabled:opacity-50 sm:col-span-2 lg:col-span-3"
              >
                Enregistrer et transmettre le bail
              </button>
            </form>
            {previewOpen && (
              <ContractPreview
                details={previewDetails}
                articles={contractArticles}
                onClose={() => setPreviewOpen(false)}
                onPrint={() =>
                  printContractPreview(previewDetails, contractArticles)
                }
              />
            )}
          </section>
        </>
      )}

      <section className="space-y-4">
        {contracts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#dce5dc] bg-white p-10 text-center text-sm text-[#849087]">
            Aucun bail à afficher pour cette adresse e-mail.
          </div>
        ) : (
          contracts.map((contract) => (
            <ContractCard
              key={contract.id}
              contract={contract}
              role={role}
              email={email}
              busy={busy}
              run={run}
            />
          ))
        )}
      </section>
    </div>
  );
}

const control =
  "w-full rounded-xl border border-[#e2e9e1] bg-[#fbfcfa] px-3.5 py-3 text-sm text-[#193b34] outline-none focus:border-[#8eac9a]";

function SelectField({
  label,
  name,
  required = false,
  value,
  onChange,
  registration,
  children,
}: {
  label: string;
  name: string;
  required?: boolean;
  value?: string;
  onChange?: (value: string) => void;
  registration?: React.SelectHTMLAttributes<HTMLSelectElement>;
  children: ReactNode;
}) {
  return (
    <label className="block text-[11px] font-bold text-[#64736a]">
      {label}
      <select
        {...registration}
        name={name}
        required={required}
        value={value}
        onChange={(event) => {
          registration?.onChange?.(event);
          onChange?.(event.target.value);
        }}
        className={`${control} mt-1`}
      >
        {children}
      </select>
    </label>
  );
}

function ContractArticleEditor({
  articles,
  onChange,
}: {
  articles: ContractArticle[];
  onChange: (articles: ContractArticle[]) => void;
}) {
  const resize = (count: number) => {
    const safeCount = Math.max(1, Math.min(30, count));
    onChange(
      Array.from(
        { length: safeCount },
        (_, index) =>
          articles[index] || { title: `Article ${index + 1}`, content: "" },
      ),
    );
  };

  return (
    <fieldset className="space-y-4 rounded-2xl border border-[#e2e9e1] p-4 sm:col-span-2 lg:col-span-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <legend className="font-bold text-[#193b34]">
            Articles du contrat
          </legend>
          <p className="mt-1 text-xs text-[#849087]">
            Ajoutez les clauses que vous souhaitez voir figurer dans le projet.
          </p>
        </div>
        <label className="text-[11px] font-bold text-[#64736a]">
          Nombre d’articles
          <input
            type="number"
            min="1"
            max="30"
            value={articles.length}
            onChange={(event) => resize(Number(event.target.value) || 1)}
            className={`${control} mt-1 w-28`}
          />
        </label>
      </div>
      <div className="space-y-3">
        {articles.map((article, index) => (
          <div
            key={index}
            className="grid gap-2 rounded-xl bg-[#f8faf7] p-3 sm:grid-cols-[1fr_2fr]"
          >
            <input
              aria-label={`Titre de l’article ${index + 1}`}
              required
              maxLength={200}
              value={article.title}
              onChange={(event) =>
                onChange(
                  articles.map((item, itemIndex) =>
                    itemIndex === index
                      ? { ...item, title: event.target.value }
                      : item,
                  ),
                )
              }
              placeholder={`Titre de l’article ${index + 1}`}
              className={control}
            />
            <textarea
              aria-label={`Texte de l’article ${index + 1}`}
              required
              maxLength={10000}
              rows={3}
              value={article.content}
              onChange={(event) =>
                onChange(
                  articles.map((item, itemIndex) =>
                    itemIndex === index
                      ? { ...item, content: event.target.value }
                      : item,
                  ),
                )
              }
              placeholder="Rédigez le contenu de cette clause"
              className={control}
            />
          </div>
        ))}
      </div>
      <button
        type="button"
        disabled={articles.length >= 30}
        onClick={() => resize(articles.length + 1)}
        className="rounded-xl border border-[#dce5dc] px-3 py-2 text-xs font-bold text-[#36584d] disabled:opacity-50"
      >
        Ajouter un article
      </button>
    </fieldset>
  );
}

function ContractPreview({
  details,
  articles,
  onClose,
  onPrint,
}: {
  details: Record<string, string>;
  articles: ContractArticle[];
  onClose: () => void;
  onPrint: () => void;
}) {
  return (
    <section className="mt-5 rounded-2xl border border-[#cfdacf] bg-[#fbfcfa] p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-bold text-[#193b34]">
          Aperçu du projet de bail
        </h3>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onPrint}
            className="rounded-xl bg-[#153a34] px-4 py-2.5 text-xs font-bold text-white"
          >
            Imprimer / enregistrer en PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#dce5dc] px-4 py-2.5 text-xs font-bold text-[#36584d]"
          >
            Fermer l’aperçu
          </button>
        </div>
      </div>
      <div className=" mt-5 max-w-3xl bg-white p-6 shadow-sm sm:p-10">
        <h4 className="text-center text-xl font-bold text-[#193b34]">
          Projet de contrat de bail à usage d’habitation
        </h4>
        <dl className="mt-6 grid gap-2 border border-[#e2e9e1] p-4 text-sm sm:grid-cols-2">
          {Object.entries(details).map(([label, value]) => (
            <div key={label}>
              <dt className="inline font-bold text-[#52645a]">{label} : </dt>
              <dd className="inline text-[#52645a]">
                {value || "À compléter"}
              </dd>
            </div>
          ))}
        </dl>
        {articles.map((article, index) => (
          <section key={index} className="mt-6">
            <h5 className="font-bold text-[#193b34]">
              Article {index + 1} — {article.title || "Sans titre"}
            </h5>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-[#52645a]">
              {article.content || "Contenu à compléter"}
            </p>
          </section>
        ))}
        <div className="mt-12 grid gap-10 text-sm text-[#52645a] sm:grid-cols-2">
          <p className="border-t border-[#aab6aa] pt-2">
            Le bailleur — signature
          </p>
          <p className="border-t border-[#aab6aa] pt-2">
            Le locataire — signature
          </p>
        </div>
      </div>
    </section>
  );
}

function ContractCard({
  contract,
  role,
  email,
  busy,
  run,
}: {
  contract: RentalContract;
  role: WorkspaceRole;
  email: string;
  busy: boolean;
  run: (action: () => Promise<void>) => Promise<void>;
}) {
  const [downloaded, setDownloaded] = useState(
    Boolean(contract.tenant_downloaded_at),
  );
  const [inventoryDownloaded, setInventoryDownloaded] = useState(
    Boolean(contract.tenant_inventory_downloaded_at),
  );
  const [codeSent, setCodeSent] = useState(false);
  const [payments, setPayments] = useState(contract.payments ?? []);
  const [paymentNotice, setPaymentNotice] = useState("");
  const signature = useRef<HTMLCanvasElement>(null);
  const forwardingForm = useForm<RentalForwardFormValues>({ resolver: zodResolver(rentalForwardSchema), defaultValues: { tenant_email: contract.tenant_email } });
  const signatureForm = useForm<RentalSignatureFormValues>({ resolver: zodResolver(rentalSignatureSchema), defaultValues: { signer_name: "", code: "", consent: false } });
  const signatureValues = signatureForm.watch();
  const canForward =
    (role === "agent" || role === "broker") &&
    contract.status === "pending_agent";
  const signable = [
    "pending_tenant",
    "accepted",
    "tenant_signed",
    "owner_signed",
  ].includes(contract.status);
  const canSign =
    (role === "tenant" || role === "owner") &&
    signable &&
    (role !== "tenant" || (downloaded && inventoryDownloaded));
  const signatureRole = role === "tenant" ? "tenant" : "owner";

  const download = async (kind: "contract" | "inventory") =>
    run(async () => {
      const response = await apiFetch(
        `${API}/rental-contracts/${contract.id}/document?kind=${kind}`,
      );
      if (!response.ok)
        throw new Error("Le document n’a pas pu être téléchargé.");
      const filename =
        response.headers
          .get("content-disposition")
          ?.match(/filename="?([^";]+)"?/i)?.[1] ||
        (kind === "inventory"
          ? "etat-des-lieux-entree.pdf"
          : "contrat-de-bail.pdf");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
      if (kind === "contract") setDownloaded(true);
      else setInventoryDownloaded(true);
    });

  const requestCode = async () =>
    run(async () => {
      await api(
        `/rental-contracts/${contract.id}/signing-code/${signatureRole}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        },
      );
      setCodeSent(true);
    });

  const sign = signatureForm.handleSubmit(async (values) =>
    run(async () => {
      const signatureData = signature.current?.toDataURL("image/png");
      if (!signatureData) throw new Error("Signez dans la zone avant de confirmer.");
      await api(`/rental-contracts/${contract.id}/sign/${signatureRole}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: values.code,
          signer_name: values.signer_name,
          signature_data: signatureData,
          consent: values.consent,
        }),
      });
    }),
  );

  return (
    <article className="rounded-2xl border border-[#e5eae3] bg-white p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-bold text-[#193b34]">
            Bail · {contract.tenant_name}
          </h2>
          <p className="mt-1 text-xs text-[#849087]">
            {contract.leased_space_type === "room"
              ? `Chambre : ${contract.leased_space_label || "à préciser"}`
              : "Logement entier"}{" "}
            · {contract.tenant_email} ·{" "}
            {contract.rent_amount.toLocaleString("fr-FR")} FCFA / mois ·{" "}
            {contract.starts_at} au {contract.ends_at}
          </p>
        </div>
        <span className="rounded-full bg-[#f0f4ef] px-3 py-1.5 text-[10px] font-bold text-[#42685a]">
          {contract.status}
        </span>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {contract.has_contract_document && (
          <button
            type="button"
            onClick={() => void download("contract")}
            disabled={busy}
            className="rounded-xl border border-[#dce5dc] px-4 py-2.5 text-xs font-bold text-[#36584d]"
          >
            Télécharger le bail
          </button>
        )}
        {contract.has_move_in_inventory && (
          <button
            type="button"
            onClick={() => void download("inventory")}
            disabled={busy}
            className="rounded-xl border border-[#dce5dc] px-4 py-2.5 text-xs font-bold text-[#36584d]"
          >
            Télécharger l’état des lieux
          </button>
        )}
        {contract.signatures?.map((item) => (
          <span
            key={item.signer_role}
            className="rounded-xl bg-[#f5f7f3] px-3 py-2.5 text-xs text-[#52645a]"
          >
            Signé par {item.signer_name}
          </span>
        ))}
      </div>
      {contract.contract_articles && contract.contract_articles.length > 0 && (
        <details className="mt-4 rounded-xl bg-[#f8faf7] p-4">
          <summary className="cursor-pointer text-xs font-bold text-[#36584d]">
            Voir les {contract.contract_articles.length} articles du bail
          </summary>
          <div className="mt-3 space-y-4">
            {contract.contract_articles.map((article, index) => (
              <section key={`${index}-${article.title}`}>
                <h3 className="text-sm font-bold text-[#193b34]">
                  Article {index + 1} — {article.title}
                </h3>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[#52645a]">
                  {article.content}
                </p>
              </section>
            ))}
          </div>
        </details>
      )}

      {role === "tenant" && contract.tenant_id && ["signed", "active"].includes(contract.status) && (
        <section className="mt-5 border-t border-[#edf0eb] pt-5">
          <h3 className="text-sm font-bold text-[#193b34]">Loyers et paiements</h3>
          <div className="mt-3 space-y-2">{(contract.installments ?? []).filter((item) => item.kind === "rent").map((installment) => {
            const linked = payments.filter((payment) => payment.rental_installment_id === installment.id);
            const settled = linked.filter((payment) => payment.status === "confirmed").reduce((total, payment) => total + payment.amount, 0);
            const pending = linked.filter((payment) => payment.status === "pending").reduce((total, payment) => total + payment.amount, 0);
            return <div key={installment.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f7f9f6] p-3 text-xs"><span><b>{installment.due_at}</b> · {installment.amount.toLocaleString("fr-FR")} FCFA · payé {settled.toLocaleString("fr-FR")} · en vérification {pending.toLocaleString("fr-FR")}</span><span className="font-bold text-[#36584d]">{Math.max(0, installment.amount - settled - pending).toLocaleString("fr-FR")} FCFA restant</span></div>;
          })}</div>
          <form className="mt-4 grid gap-3 sm:grid-cols-4" onSubmit={(event) => { event.preventDefault(); const form = new FormData(event.currentTarget); void run(async () => { const installmentId = String(form.get("installment_id") || ""); const installment = contract.installments?.find((item) => item.id === installmentId); if (!installment) throw new Error("Choisissez une échéance à payer."); const result = await api<{ data: (typeof payments)[number] }>(`/rental-contracts/${contract.id}/payments`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ payer_id: contract.tenant_id, rental_installment_id: installment.id, amount: Number(form.get("amount")), kind: "rent", method: String(form.get("method")) }) }); setPayments((current) => [result.data, ...current]); setPaymentNotice("Paiement déclaré. Il sera comptabilisé après confirmation du bailleur."); event.currentTarget.reset(); }); }}>
            <label className="text-[11px] font-bold text-[#64736a]">Échéance<select name="installment_id" required className={`${control} mt-1`}>{(contract.installments ?? []).filter((item) => item.kind === "rent" && item.amount > payments.filter((p) => p.rental_installment_id === item.id && ["pending", "confirmed"].includes(p.status)).reduce((sum, p) => sum + p.amount, 0)).map((item) => <option key={item.id} value={item.id}>{item.due_at} · {item.amount.toLocaleString("fr-FR")} FCFA</option>)}</select></label>
            <label className="text-[11px] font-bold text-[#64736a]">Montant (FCFA)<input name="amount" type="number" required min="1" max={contract.rent_amount} defaultValue={contract.rent_amount} className={`${control} mt-1`}/></label>
            <label className="text-[11px] font-bold text-[#64736a]">Mode<select name="method" className={`${control} mt-1`}><option value="bank_transfer">Virement bancaire</option><option value="cash">Espèces</option><option value="mobile_money" disabled>Mobile Money — à configurer</option></select></label>
            <button disabled={busy || !contract.installments?.some((item) => item.kind === "rent")} className="self-end rounded-xl bg-[#153a34] px-4 py-3 text-xs font-bold text-white disabled:opacity-50">Déclarer le paiement</button>
          </form>
          {paymentNotice && <p className="mt-2 text-xs text-[#36584d]">{paymentNotice}</p>}
          {payments.filter((payment) => payment.kind === "rent").map((payment) => <p key={payment.id} className="mt-2 text-[11px] text-[#718077]">{payment.amount.toLocaleString("fr-FR")} FCFA · {payment.method || "paiement"} · {payment.status === "confirmed" ? "Confirmé" : "En attente de vérification"}</p>)}
        </section>
      )}

      {canForward && (
        <form
          className="mt-5 flex flex-col gap-3 border-t border-[#edf0eb] pt-5 sm:flex-row"
          onSubmit={forwardingForm.handleSubmit(async (values) => run(async () => {
              await api(`/rental-contracts/${contract.id}/forward`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  tenant_email: values.tenant_email,
                }),
              });
            }))}
        >
          <label className="flex-1 text-xs font-bold text-[#52645a]">
            Adresse du locataire (modifiable)
            <input
              type="email"
              {...forwardingForm.register("tenant_email")}
              className={`${control} mt-1`}
            />
            {forwardingForm.formState.errors.tenant_email && <span role="alert" className="mt-1 block text-xs text-red-600">{forwardingForm.formState.errors.tenant_email.message}</span>}
          </label>
          <button
            disabled={busy}
            className="self-end rounded-xl bg-[#153a34] px-4 py-3 text-xs font-bold text-white"
          >
            Transmettre au locataire
          </button>
        </form>
      )}

      {role === "tenant" &&
        contract.status === "pending_tenant" &&
        (!downloaded || !inventoryDownloaded) && (
          <p className="mt-4 rounded-xl bg-[#fff9e9] p-3 text-xs text-[#775a20]">
            Téléchargez et lisez le bail ainsi que l’état des lieux avant de le
            signer.
          </p>
        )}
      {canSign && (
        <div className="mt-5 border-t border-[#edf0eb] pt-5">
          {!codeSent ? (
            <button
              type="button"
              onClick={() => void requestCode()}
              disabled={
                busy ||
                (role === "tenant" && (!downloaded || !inventoryDownloaded))
              }
              className="rounded-xl bg-[#153a34] px-4 py-3 text-xs font-bold text-white"
            >
              Recevoir mon code de signature
            </button>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-[#64736a]">
                Un code de vérification a été envoyé à {email}.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  {...signatureForm.register("signer_name")}
                  placeholder="Nom complet du signataire"
                  className={control}
                />
                <input
                  {...signatureForm.register("code")}
                  placeholder="Code reçu par e-mail"
                  inputMode="numeric"
                  maxLength={6}
                  className={control}
                />
              </div>
              {(signatureForm.formState.errors.signer_name || signatureForm.formState.errors.code) && <p role="alert" className="text-xs text-red-600">{signatureForm.formState.errors.signer_name?.message || signatureForm.formState.errors.code?.message}</p>}
              <SignaturePad ref={signature} />
              <label className="flex items-start gap-2 text-xs leading-5 text-[#64736a]">
                <input
                  type="checkbox"
                  {...signatureForm.register("consent")}
                  className="mt-1 accent-[#28675b]"
                />
                Je confirme avoir lu le bail, je consens à le signer
                électroniquement et j’accepte que cette signature soit
                enregistrée avec la date, le document et mon adresse e-mail.
              </label>
              {signatureForm.formState.errors.consent && <p role="alert" className="text-xs text-red-600">{signatureForm.formState.errors.consent.message}</p>}
              <button
                type="button"
                onClick={() => void sign()}
                disabled={busy || signatureValues.code?.length !== 6 || !signatureValues.consent}
                className="rounded-xl bg-[#153a34] px-4 py-3 text-xs font-bold text-white disabled:opacity-50"
              >
                Signer le bail
              </button>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

function SignaturePad({ ref }: { ref: RefObject<HTMLCanvasElement | null> }) {
  const drawing = useRef(false);
  const point = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget;
    const rect = canvas.getBoundingClientRect();
    const context = canvas.getContext("2d");
    if (!context) return;
    context.lineWidth = 2.2;
    context.lineCap = "round";
    context.strokeStyle = "#193b34";
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    if (event.type === "pointerdown") {
      drawing.current = true;
      canvas.setPointerCapture(event.pointerId);
      context.beginPath();
      context.moveTo(x, y);
    } else if (drawing.current) {
      context.lineTo(x, y);
      context.stroke();
    }
  };
  return (
    <div>
      <p className="mb-1 text-xs font-bold text-[#52645a]">Votre signature</p>
      <canvas
        ref={ref}
        width={720}
        height={190}
        onPointerDown={point}
        onPointerMove={point}
        onPointerUp={() => {
          drawing.current = false;
        }}
        onPointerCancel={() => {
          drawing.current = false;
        }}
        className="h-32 w-full touch-none rounded-xl border border-dashed border-[#bac9bd] bg-[#fbfcfa]"
      />
      <button
        type="button"
        onClick={() => {
          const context = ref.current?.getContext("2d");
          if (context)
            context.clearRect(0, 0, ref.current!.width, ref.current!.height);
        }}
        className="mt-1 text-[11px] font-semibold text-[#6c7d72]"
      >
        Effacer la signature
      </button>
    </div>
  );
}
