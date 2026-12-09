"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, FileText, LoaderCircle, UserRound, X } from "lucide-react";
import {
  fetchOwnerAccountRequests,
  openAccountApprovalDocument,
  reviewOwnerAccountRequest,
  type OwnerAccountRequest,
} from "@/actions/approvals/accountApprovalActions";
import { readCurrentUser } from "@/data/currentUser";

const roleLabels: Record<OwnerAccountRequest["role"], string> = {
  owner: "Propriétaire",
  broker: "Démarcheur immobilier",
  developer: "Promoteur / constructeur",
};

function missingInformation(request: OwnerAccountRequest): string[] {
  const missing: string[] = [];
  if (!request.name.trim() || !request.last_name.trim()) missing.push("nom complet");
  if (!request.email.trim()) missing.push("adresse e-mail");
  if (!request.phone.trim()) missing.push("téléphone");
  if (!request.identity_number?.trim()) missing.push("numéro de pièce d’identité");
  if (!request.has_identity_document) missing.push("justificatif d’identité");
  return missing;
}

export default function OwnerApprovalInbox() {
  const [requests, setRequests] = useState<OwnerAccountRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [rejectingId, setRejectingId] = useState("");
  const [rejectionNote, setRejectionNote] = useState("");
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    try {
      setRequests(await fetchOwnerAccountRequests());
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Chargement des demandes impossible.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      const user = readCurrentUser();
      if (!user || user.role !== "agent") {
        setMessage("Connectez-vous avec un compte agent immobilier pour consulter ces demandes.");
        setLoading(false);
        return;
      }
      void refresh();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [refresh]);

  const decide = async (request: OwnerAccountRequest, decision: "approved" | "rejected", note?: string) => {
    setBusyId(request.id);
    setMessage("");
    try {
      await reviewOwnerAccountRequest(request.id, decision, note);
      setRequests((current) => current.filter((item) => item.id !== request.id));
      setRejectingId("");
      setRejectionNote("");
      setMessage(decision === "approved" ? "Compte approuvé." : "Demande refusée. Le motif a été transmis au demandeur.");
    } catch (error) {
      if (error instanceof Error && error.message === "Cette demande a déjà été traitée ou supprimée.") {
        await refresh();
      }
      setMessage(error instanceof Error ? error.message : "La validation a échoué.");
    } finally {
      setBusyId("");
    }
  };

  const confirmRejection = (request: OwnerAccountRequest) => {
    const note = rejectionNote.trim();
    if (note.length < 10) {
      setMessage("Expliquez le motif du refus en au moins 10 caractères.");
      return;
    }
    void decide(request, "rejected", note);
  };

  return (
    <section className="mb-8 rounded-2xl border border-[#e5ebe4] bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#edf4ed] text-[#28675b]"><UserRound size={19} /></span>
        <div>
          <h2 className="font-bold text-[#193b34]">Inscriptions à vérifier</h2>
          <p className="mt-1 text-sm text-[#77857c]">Consultez les informations et justificatifs avant de valider le compte.</p>
        </div>
      </div>
      {message && <p role="status" className="mb-4 rounded-xl bg-[#f5f7f3] p-3 text-sm text-[#456056]">{message}</p>}
      {loading ? (
        <div className="flex items-center gap-2 py-5 text-sm text-[#77857c]"><LoaderCircle className="animate-spin" size={17} /> Chargement des demandes…</div>
      ) : requests.length === 0 ? (
        <p className="py-4 text-sm text-[#77857c]">Aucune inscription en attente.</p>
      ) : (
        <ul className="divide-y divide-[#edf0eb]">
          {requests.map((request) => {
            const missing = missingInformation(request);
            return (
              <li key={request.id} className="py-5">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-[#193b34]">{request.name} {request.last_name}</h3>
                      <span className="rounded-full bg-[#edf4ed] px-2.5 py-1 text-[11px] font-semibold text-[#28675b]">{roleLabels[request.role]}</span>
                    </div>
                    <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                      <div><dt className="text-xs text-[#87928b]">E-mail</dt><dd className="break-all text-[#46574e]">{request.email || "Non renseigné"}</dd></div>
                      <div><dt className="text-xs text-[#87928b]">Téléphone</dt><dd className="text-[#46574e]">{request.phone || "Non renseigné"}</dd></div>
                      <div><dt className="text-xs text-[#87928b]">Numéro de pièce</dt><dd className="text-[#46574e]">{request.identity_number || "Non renseigné"}</dd></div>
                      <div><dt className="text-xs text-[#87928b]">Localité</dt><dd className="text-[#46574e]">{[request.neighborhood, request.commune].filter(Boolean).join(", ") || "Non renseignée"}</dd></div>
                      <div><dt className="text-xs text-[#87928b]">Référence parcellaire</dt><dd className="text-[#46574e]">{request.parcel_reference || "Non renseignée"}</dd></div>
                      {request.created_at && <div><dt className="text-xs text-[#87928b]">Inscription reçue</dt><dd className="text-[#46574e]">{new Date(request.created_at).toLocaleDateString("fr-FR")}</dd></div>}
                    </dl>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {request.has_identity_document && <button type="button" onClick={() => void openAccountApprovalDocument(request.id, "identity").catch((error) => setMessage(error instanceof Error ? error.message : "Ouverture du document impossible."))} className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfe8df] px-2.5 py-1.5 text-xs font-semibold text-[#28675b]"><FileText size={14} /> Pièce d’identité</button>}
                      {request.has_property_document && <button type="button" onClick={() => void openAccountApprovalDocument(request.id, "property").catch((error) => setMessage(error instanceof Error ? error.message : "Ouverture du document impossible."))} className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfe8df] px-2.5 py-1.5 text-xs font-semibold text-[#28675b]"><FileText size={14} /> Justificatif du bien</button>}
                    </div>
                    <p className={`mt-4 rounded-lg px-3 py-2 text-xs ${missing.length ? "bg-[#fff5e8] text-[#8a5a16]" : "bg-[#edf7ef] text-[#28675b]"}`}>
                      {missing.length ? `Informations manquantes : ${missing.join(", ")}.` : "Les informations obligatoires sont renseignées. Vérifiez les pièces jointes avant validation."}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col gap-2 lg:w-52">
                    {rejectingId === request.id ? (
                      <>
                        <label className="text-xs font-semibold text-[#46574e]" htmlFor={`reject-note-${request.id}`}>Motif à transmettre au demandeur</label>
                        <textarea id={`reject-note-${request.id}`} value={rejectionNote} onChange={(event) => setRejectionNote(event.target.value)} rows={4} maxLength={2000} placeholder="Ex. Le justificatif d’identité est illisible. Merci d’envoyer une photo plus nette." className="w-full rounded-xl border border-[#dfe6df] p-3 text-sm text-[#193b34] outline-none focus:border-[#9b493c]" />
                        <p className="text-[11px] text-[#87928b]">10 caractères minimum. Cette explication sera envoyée au demandeur.</p>
                        <button type="button" disabled={!!busyId} onClick={() => confirmRejection(request)} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#9b493c] px-3 py-2.5 text-xs font-bold text-white disabled:opacity-50">{busyId === request.id ? <LoaderCircle className="animate-spin" size={15} /> : <X size={15} />} Confirmer le refus</button>
                        <button type="button" disabled={!!busyId} onClick={() => { setRejectingId(""); setRejectionNote(""); }} className="rounded-lg border border-[#e5ebe4] px-3 py-2 text-xs font-semibold text-[#64736a]">Annuler</button>
                      </>
                    ) : (
                      <>
                        <button type="button" disabled={!!busyId} onClick={() => { setRejectingId(request.id); setRejectionNote(""); setMessage(""); }} className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#e5d4d0] px-3 py-2.5 text-xs font-bold text-[#9b493c] disabled:opacity-50"><X size={15} /> Refuser</button>
                        <button type="button" disabled={!!busyId} onClick={() => void decide(request, "approved")} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#153a34] px-3 py-2.5 text-xs font-bold text-white disabled:opacity-50">{busyId === request.id ? <LoaderCircle className="animate-spin" size={15} /> : <Check size={15} />} Approuver</button>
                      </>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
