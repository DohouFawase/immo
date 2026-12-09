"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, LoaderCircle, UserRound, X } from "lucide-react";
import { fetchOwnerAccountRequests, reviewOwnerAccountRequest, type OwnerAccountRequest } from "@/actions/approvals/accountApprovalActions";
import { readCurrentUser } from "@/data/currentUser";

export default function OwnerApprovalInbox() {
  const [requests, setRequests] = useState<OwnerAccountRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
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
    const user = readCurrentUser();
    if (!user || user.role !== "agent") {
      setMessage("Connectez-vous avec un compte agent immobilier pour consulter ces demandes.");
      setLoading(false);
      return;
    }
    void refresh();
  }, [refresh]);

  const decide = async (request: OwnerAccountRequest, decision: "approved" | "rejected") => {
    setBusyId(request.id);
    setMessage("");
    try {
      await reviewOwnerAccountRequest(request.id, decision);
      setRequests((current) => current.filter((item) => item.id !== request.id));
      setMessage(decision === "approved" ? "Compte propriétaire approuvé." : "Demande refusée.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "La validation a échoué.");
    } finally {
      setBusyId("");
    }
  };

  return (
    <section className="mb-8 rounded-2xl border border-[#e5ebe4] bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#edf4ed] text-[#28675b]"><UserRound size={19} /></span>
        <div><h2 className="font-bold text-[#193b34]">Inscriptions de propriétaires à valider</h2><p className="mt-1 text-sm text-[#77857c]">Vérifiez les demandes avant d’autoriser l’accès à leur espace.</p></div>
      </div>
      {message && <p role="status" className="mb-4 rounded-xl bg-[#f5f7f3] p-3 text-sm text-[#456056]">{message}</p>}
      {loading ? <div className="flex items-center gap-2 py-5 text-sm text-[#77857c]"><LoaderCircle className="animate-spin" size={17} /> Chargement des demandes…</div>
        : requests.length === 0 ? <p className="py-4 text-sm text-[#77857c]">Aucune inscription de propriétaire en attente.</p>
          : <ul className="divide-y divide-[#edf0eb]">{requests.map((request) => <li key={request.id} className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="font-semibold text-[#193b34]">{request.name} {request.last_name}</p><p className="mt-1 text-sm text-[#64736a]">{request.email} · {request.phone}</p><p className="mt-1 text-xs text-[#87928b]">{[request.neighborhood, request.commune].filter(Boolean).join(", ") || "Localité non renseignée"}</p></div>
            <div className="flex gap-2"><button type="button" disabled={!!busyId} onClick={() => void decide(request, "rejected")} className="inline-flex items-center gap-2 rounded-lg border border-[#e5d4d0] px-3 py-2 text-xs font-bold text-[#9b493c] disabled:opacity-50"><X size={15} /> Refuser</button><button type="button" disabled={!!busyId} onClick={() => void decide(request, "approved")} className="inline-flex items-center gap-2 rounded-lg bg-[#153a34] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{busyId === request.id ? <LoaderCircle className="animate-spin" size={15} /> : <Check size={15} />} Approuver</button></div>
          </li>)}</ul>}
    </section>
  );
}
