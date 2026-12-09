/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useState } from "react";
import { readCurrentUser } from "@/data/currentUser";
import { apiFetch } from "@/lib/apiFetch";

const API = (
  process.env.NEXT_PUBLIC_LAND_API_URL || "http://localhost:8000/api"
).replace(/\/$/, "");
type Contract = {
  id: string;
  tenant_name: string;
  rent_amount: number;
  property?: { title: string };
};
type Ticket = {
  id: string;
  title: string;
  description: string;
  category: string;
  urgency: string;
  status: string;
  final_cost?: number;
  contract?: { tenant_name: string; property?: { title: string } };
  photos?: { id: string; original_name: string }[];
};
const statusLabels: Record<string, string> = {
  submitted: "Reçue",
  assigned: "Attribuée",
  in_progress: "En cours",
  resolved: "Résolue",
  closed: "Clôturée",
};

export default function MaintenancePage() {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<string | null>(null);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const ownerMode = role === "owner";
  const tenantMode = role === "tenant";
  const reload = async (userEmail: string) => {
    const [contractResponse, ticketResponse] = await Promise.all([
      apiFetch(`${API}/rental-contracts`),
      apiFetch(`${API}/maintenance-requests`),
    ]);
    const contractBody = await contractResponse.json();
    const ticketBody = await ticketResponse.json();
    if (!contractResponse.ok || !ticketResponse.ok)
      throw new Error(
        contractBody.message || ticketBody.message || "Chargement impossible.",
      );
    setContracts(contractBody.data);
    setTickets(ticketBody.data.data);
  };
  useEffect(() => {
    const user = readCurrentUser();
    if (!user?.email) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setError("Connectez-vous pour ouvrir le suivi des réparations.");
      return;
    }
    setEmail(user.email);
    setRole(user.role);
  }, []);
  useEffect(() => {
    if (!email || !role) return;
    void reload(email).catch((e: unknown) =>
      setError(e instanceof Error ? e.message : "Erreur de chargement."),
    );
  }, [email, role]);
  const submit = async (form: HTMLFormElement) => {
    setBusy(true);
    setError("");
    const data = new FormData(form);
    try {
      const response = await apiFetch(`${API}/maintenance-requests`, {
        method: "POST",
        body: data,
      });
      const body = await response.json();
      if (!response.ok)
        throw new Error(
          body.message ||
            (Object.values(body.errors ?? {}).flat()[0] as string) ||
            "Envoi impossible.",
        );
      form.reset();
      await reload(email);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Envoi impossible.");
    } finally {
      setBusy(false);
    }
  };
  const changeStatus = async (ticket: Ticket, status: string) => {
    const response = await apiFetch(
      `${API}/maintenance-requests/${ticket.id}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, final_cost: ticket.final_cost }),
      },
    );
    if (response.ok) await reload(email);
    else setError("Mise à jour du ticket impossible.");
  };
  return (
    <article className=" space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-widest text-[#a17b35]">
          Suivi du logement
        </p>
        <h1 className="mt-2 text-3xl font-bold text-[#153a34]">
          Réparations et maintenance
        </h1>
        <p className="mt-2 text-sm text-[#718077]">
          Signalez un problème, joignez des photos et suivez sa résolution.
        </p>
      </header>
      {error && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}
      {tenantMode && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit(event.currentTarget);
          }}
          className="grid gap-3 rounded-2xl border bg-white p-5 sm:grid-cols-2"
        >
          <h2 className="font-bold text-[#153a34] sm:col-span-2">
            Nouvelle demande
          </h2>
          <label className="text-xs font-semibold">
            Bail
            <select
              name="contract_id"
              required
              className="mt-1 w-full rounded-lg border p-3"
            >
              {contracts.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.property?.title || "Logement"} — {c.tenant_name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold">
            Catégorie
            <select
              name="category"
              className="mt-1 w-full rounded-lg border p-3"
            >
              <option value="plumbing">Plomberie</option>
              <option value="electricity">Électricité</option>
              <option value="appliance">Équipement</option>
              <option value="structure">Structure</option>
              <option value="other">Autre</option>
            </select>
          </label>
          <label className="text-xs font-semibold">
            Titre
            <input
              name="title"
              required
              maxLength={180}
              className="mt-1 w-full rounded-lg border p-3"
              placeholder="Ex. fuite sous l’évier"
            />
          </label>
          <label className="text-xs font-semibold">
            Urgence
            <select
              name="urgency"
              className="mt-1 w-full rounded-lg border p-3"
            >
              <option value="normal">Normale</option>
              <option value="low">Faible</option>
              <option value="urgent">Urgente</option>
            </select>
          </label>
          <label className="text-xs font-semibold sm:col-span-2">
            Description
            <textarea
              name="description"
              required
              rows={3}
              className="mt-1 w-full rounded-lg border p-3"
            />
          </label>
          <label className="text-xs font-semibold sm:col-span-2">
            Photos (8 maximum)
            <input
              name="photos[]"
              type="file"
              accept="image/*"
              multiple
              className="mt-1 block w-full rounded-lg border p-3"
            />
          </label>
          <button
            disabled={busy || !contracts.length}
            className="rounded-xl bg-[#153a34] px-4 py-3 text-sm font-bold text-white disabled:opacity-50 sm:col-span-2"
          >
            {busy ? "Envoi…" : "Envoyer la demande"}
          </button>
        </form>
      )}
      <section className="space-y-3">
        {tickets.map((ticket) => (
          <div key={ticket.id} className="rounded-2xl border bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-bold text-[#153a34]">{ticket.title}</h2>
                <p className="mt-1 text-xs text-[#718077]">
                  {ticket.contract?.property?.title || "Logement"} ·{" "}
                  {ticket.contract?.tenant_name || "Locataire"} ·{" "}
                  {ticket.urgency === "urgent" ? "Urgente" : "Normale"}
                </p>
              </div>
              {ownerMode ? (
                <select
                  value={ticket.status}
                  onChange={(e) => void changeStatus(ticket, e.target.value)}
                  className="rounded-lg border p-2 text-sm"
                >
                  {Object.entries(statusLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="rounded-full bg-[#eaf1e9] px-3 py-1 text-xs font-bold text-[#31564b]">
                  {statusLabels[ticket.status] || ticket.status}
                </span>
              )}
            </div>
            <p className="mt-3 text-sm text-[#53665c]">{ticket.description}</p>
            {ticket.photos?.length ? (
              <div className="mt-3 flex flex-wrap gap-3">
                {ticket.photos.map((photo) => (
                  <a
                    key={photo.id}
                    href={`${API}/maintenance-requests/${ticket.id}/photos/${photo.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-[#a17b35] underline"
                  >
                    {photo.original_name || "Voir la photo"}
                  </a>
                ))}
              </div>
            ) : null}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {ownerMode && (
                <label className="text-xs">
                  Coût final (FCFA)
                  <input
                    type="number"
                    min="0"
                    defaultValue={ticket.final_cost || ""}
                    onBlur={(e) => {
                      const final_cost = Number(e.target.value);
                      void apiFetch(
                        `${API}/maintenance-requests/${ticket.id}`,
                        {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            status: ticket.status,
                            final_cost,
                          }),
                        },
                      );
                    }}
                    className="ml-2 w-36 rounded border p-2"
                  />
                </label>
              )}
            </div>
          </div>
        ))}
        {!tickets.length && (
          <p className="rounded-2xl bg-white p-8 text-center text-sm text-[#718077]">
            Aucune demande de réparation pour le moment.
          </p>
        )}
      </section>
    </article>
  );
}
