"use client";

import { FormEvent, useEffect, useState } from "react";
import { Download, Printer, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { readCurrentUser } from "@/data/currentUser";
import { apiFetch } from "@/lib/apiFetch";

const API = (process.env.NEXT_PUBLIC_LAND_API_URL || "http://localhost:8000/api").replace(/\/$/, "");
type Report = { from: string; to: string; property_id: string | null; properties: { id: string; title: string }[]; received_total: number; expenses_total: number; net_total: number; balance_due: number; active_contracts: number; monthly: { month: string; received: number; expenses: number; net: number }[]; payments: { id: string; date: string; property: string; kind: string; amount: number; method: string }[]; pending_payments: { id: string; date: string; property: string; tenant: string; kind: string; amount: number; method: string }[]; expenses: { id: string; date: string; property: string; title: string; amount: number }[] };
const fmt = (amount: number) => `${new Intl.NumberFormat("fr-FR").format(amount)} FCFA`;

export default function OwnerFinancialReport() {
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [propertyId, setPropertyId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);

  const queryString = () => {
    const params = new URLSearchParams();
    if (propertyId) params.set("property_id", propertyId);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    return params.toString();
  };

  const loadReport = async () => {
    if (!email) return;
    setBusy(true); setError("");
    try {
      const response = await apiFetch(`${API}/owner-financial-report?${queryString()}`);
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Impossible de charger le bilan.");
      setReport(body.data);
      if (!from) setFrom(body.data.from);
      if (!to) setTo(body.data.to);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Erreur de chargement."); }
    finally { setBusy(false); }
  };

  useEffect(() => {
    const current = readCurrentUser();
    if (!current?.email) { setError("Connectez-vous comme propriétaire pour consulter ce bilan."); return; }
    setEmail(current.email);
  }, []);
  useEffect(() => { if (email) void loadReport(); }, [email]);

  const applyFilters = (event: FormEvent) => { event.preventDefault(); void loadReport(); };
  const exportReport = async () => {
    const response = await apiFetch(`${API}/owner-financial-report/export?${queryString()}`);
    if (!response.ok) { setError("L’export du bilan a échoué."); return; }
    const url = URL.createObjectURL(await response.blob());
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `bilan-locatif-${from}-${to}.csv`; anchor.click(); URL.revokeObjectURL(url);
  };
  const confirmPayment = async (paymentId: string) => {
    const response = await apiFetch(`${API}/rental-payments/${paymentId}/confirm`, { method: "POST" });
    const body = await response.json();
    if (!response.ok) { setError(body.message || "La confirmation du paiement a échoué."); return; }
    await loadReport();
  };

  if (error && !report) return <section className="rounded-2xl bg-white p-6 text-sm text-[#8b4034]">{error}</section>;
  if (!report) return <p className="p-6 text-sm text-[#718077]">Chargement du bilan propriétaire…</p>;
  const cards = [["Loyers encaissés", report.received_total, TrendingUp], ["Dépenses saisies", report.expenses_total, TrendingDown], ["Solde net", report.net_total, Wallet], ["Loyers restant dus", report.balance_due, Wallet]] as const;
  return <article className="mx-auto max-w-6xl space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-[#a17b35]">Gestion locative</p><h1 className="mt-2 text-3xl font-bold text-[#153a34]">Bilan financier propriétaire</h1><p className="mt-2 text-sm text-[#718077]">Recettes et dépenses par logement et période.</p></div><div className="flex gap-2"><button onClick={() => window.print()} className="rounded-xl border bg-white px-4 py-2 text-sm font-semibold"><Printer className="mr-2 inline" size={15}/>Imprimer</button><button onClick={() => void exportReport()} className="rounded-xl bg-[#153a34] px-4 py-2 text-sm font-semibold text-white"><Download className="mr-2 inline" size={15}/>Exporter CSV</button></div></div>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    <form onSubmit={applyFilters} className="grid gap-3 rounded-2xl border border-[#e5eae3] bg-white p-5 sm:grid-cols-2 lg:grid-cols-4"><label className="text-xs font-semibold text-[#53665c]">Logement<select value={propertyId} onChange={(event) => setPropertyId(event.target.value)} className="mt-1 w-full rounded-lg border p-3"><option value="">Tous les logements</option>{report.properties.map((property) => <option key={property.id} value={property.id}>{property.title}</option>)}</select></label><label className="text-xs font-semibold text-[#53665c]">Du<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="mt-1 w-full rounded-lg border p-3"/></label><label className="text-xs font-semibold text-[#53665c]">Au<input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="mt-1 w-full rounded-lg border p-3"/></label><button disabled={busy} className="self-end rounded-xl bg-[#153a34] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Chargement…" : "Appliquer les filtres"}</button></form>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([label, amount, Icon]) => <div key={label} className="rounded-2xl border border-[#e5eae3] bg-white p-5"><Icon size={18} className="text-[#a17b35]"/><p className="mt-4 text-xs text-[#718077]">{label}</p><p className="mt-1 text-xl font-bold text-[#153a34]">{fmt(amount)}</p></div>)}</section>
    <section className="rounded-2xl border border-[#e5eae3] bg-white p-5"><h2 className="font-bold text-[#153a34]">Évolution mensuelle · {new Date(`${report.from}T00:00:00`).toLocaleDateString("fr-FR")} – {new Date(`${report.to}T00:00:00`).toLocaleDateString("fr-FR")}</h2><div className="mt-4 overflow-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead className="text-xs text-[#87928b]"><tr><th className="p-2">Mois</th><th className="p-2">Recettes</th><th className="p-2">Dépenses</th><th className="p-2">Net</th></tr></thead><tbody className="divide-y">{report.monthly.map((month) => <tr key={month.month}><td className="p-2">{new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(new Date(`${month.month}-01`))}</td><td className="p-2">{fmt(month.received)}</td><td className="p-2">{fmt(month.expenses)}</td><td className="p-2 font-semibold">{fmt(month.net)}</td></tr>)}</tbody></table></div></section>
    <section className="grid gap-5 lg:grid-cols-2">{[["Paiements confirmés", report.payments.map((row) => [row.id, row.date, row.property, row.kind, row.amount] as const)], ["Dépenses de maintenance", report.expenses.map((row) => [row.id, row.date, row.property, row.title, -row.amount] as const)]].map(([title, rows]) => <div key={title as string} className="rounded-2xl border border-[#e5eae3] bg-white p-5"><h2 className="font-bold text-[#153a34]">{title as string}</h2><div className="mt-3 space-y-3">{(rows as readonly (readonly [string, string, string, string, number])[]).length ? (rows as readonly (readonly [string, string, string, string, number])[]).map(([id, date, property, detail, amount]) => <div key={id} className="flex justify-between gap-3 border-t pt-3 text-sm"><div><p className="font-semibold text-[#29473f]">{property || "Logement"}</p><p className="text-xs text-[#87928b]">{new Date(date).toLocaleDateString("fr-FR")} · {detail}</p></div><b>{fmt(amount)}</b></div>) : <p className="text-sm text-[#87928b]">Aucune donnée enregistrée.</p>}</div></div>)}</section>
    {report.pending_payments.length > 0 && <section className="rounded-2xl border border-[#e5eae3] bg-white p-5"><h2 className="font-bold text-[#153a34]">Paiements à vérifier</h2><p className="mt-1 text-xs text-[#718077]">Confirmez seulement après avoir reçu le virement ou les espèces.</p><div className="mt-3 space-y-3">{report.pending_payments.map((payment) => <div key={payment.id} className="flex flex-wrap items-center justify-between gap-3 border-t pt-3"><div><p className="text-sm font-semibold text-[#29473f]">{payment.tenant} · {payment.property || "Logement"}</p><p className="text-xs text-[#87928b]">{new Date(payment.date).toLocaleDateString("fr-FR")} · {payment.method || "Moyen non précisé"} · {payment.kind}</p></div><div className="flex items-center gap-3"><b className="text-sm">{fmt(payment.amount)}</b><button onClick={() => void confirmPayment(payment.id)} className="rounded-lg bg-[#153a34] px-3 py-2 text-xs font-bold text-white">Confirmer reçu</button></div></div>)}</div></section>}
    <p className="text-xs text-[#87928b]">Contrats actifs : {report.active_contracts}. Les dépenses comprennent uniquement les réparations avec un coût final enregistré.</p>
  </article>;
}
