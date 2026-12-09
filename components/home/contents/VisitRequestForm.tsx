"use client";

import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import { createVisit } from "@/actions/visits";
import { useAppDispatch } from "@/store/hooks";
import { readCurrentUser } from "@/data/currentUser";

export default function VisitRequestForm({ propertyId }: { propertyId: string }) {
  const dispatch = useAppDispatch();
  const [scheduledAt, setScheduledAt] = useState("");
  const [visitorName, setVisitorName] = useState("");
  const [visitorEmail, setVisitorEmail] = useState("");
  const [visitorPhone, setVisitorPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<ReturnType<typeof readCurrentUser>>(null);

  useEffect(() => {
    const currentUser = readCurrentUser();
    setUser(currentUser);
    if (currentUser) {
      setVisitorName(`${currentUser.name} ${currentUser.last_name}`.trim());
      setVisitorEmail(currentUser.email);
      setVisitorPhone(currentUser.phone || "");
    }
  }, []);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      await dispatch(createVisit({
        property_id: propertyId,
        visitor_name: visitorName.trim(),
        visitor_email: visitorEmail.trim(),
        visitor_phone: visitorPhone.trim(),
        scheduled_at: new Date(scheduledAt).toISOString(),
        notes: notes.trim() || undefined,
      })).unwrap();
      setMessage("Votre demande a été envoyée. L’agent immobilier pourra vous recontacter pour confirmer le créneau.");
      setScheduledAt("");
      setNotes("");
    } catch (caught) {
      setError(typeof caught === "string" ? caught : "La demande de visite n’a pas pu être envoyée.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-6 rounded-2xl border border-[#e5eae3] p-4">
      <h3 className="flex items-center gap-2 text-sm font-bold text-[#193b34]"><CalendarDays size={16}/>Demander une visite</h3>
      <p className="mt-1 text-xs leading-5 text-[#78867e]">Pas besoin de créer un compte. Laissez vos coordonnées pour que l’agent vous confirme la visite.</p>
      <label className="mt-3 block text-xs font-semibold text-[#52645a]">Nom complet<input required maxLength={255} autoComplete="name" value={visitorName} onChange={(event) => setVisitorName(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#e2e9e1] bg-[#fbfcfa] px-3 py-2.5 text-sm"/></label>
      <label className="mt-3 block text-xs font-semibold text-[#52645a]">Adresse e-mail<input required type="email" maxLength={255} autoComplete="email" value={visitorEmail} onChange={(event) => setVisitorEmail(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#e2e9e1] bg-[#fbfcfa] px-3 py-2.5 text-sm"/></label>
      <label className="mt-3 block text-xs font-semibold text-[#52645a]">Téléphone<input required type="tel" maxLength={40} autoComplete="tel" value={visitorPhone} onChange={(event) => setVisitorPhone(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#e2e9e1] bg-[#fbfcfa] px-3 py-2.5 text-sm"/></label>
      <label className="mt-3 block text-xs font-semibold text-[#52645a]">Créneau souhaité<input required type="datetime-local" min={new Date(Date.now() + 60000).toISOString().slice(0, 16)} value={scheduledAt} onChange={(event) => setScheduledAt(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#e2e9e1] bg-[#fbfcfa] px-3 py-2.5 text-sm"/></label>
      <label className="mt-3 block text-xs font-semibold text-[#52645a]">Message (facultatif)<textarea value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={2000} rows={3} className="mt-1.5 w-full rounded-xl border border-[#e2e9e1] bg-[#fbfcfa] px-3 py-2.5 text-sm" placeholder="Précisez vos disponibilités…"/></label>
      {error && <p role="alert" className="mt-3 text-xs text-red-700">{error}</p>}
      {message && <p role="status" className="mt-3 text-xs text-green-700">{message}</p>}
      <button disabled={loading} className="mt-3 w-full rounded-xl bg-[#153a34] px-4 py-3 text-xs font-bold text-white disabled:opacity-60">{loading ? "Envoi…" : "Envoyer la demande"}</button>
    </form>
  );
}
