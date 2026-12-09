"use client";

import Link from "next/link";
import { Bell, CheckCheck, ChevronRight } from "lucide-react";
import { useNotifications } from "@/components/agents/notifications/NotificationProvider";

export default function NotificationsPage() {
  const { notifications, loading, error, markRead, markAllRead } = useNotifications();

  return (
    <section className="mx-auto max-w-4xl">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-[#a17b35]">Centre d’activité</p>
          <h1 className="mt-2 text-2xl font-bold text-[#193b34]">Notifications</h1>
          <p className="mt-1 text-sm text-[#77857c]">Les nouvelles alertes apparaissent automatiquement.</p>
        </div>
        <button type="button" onClick={() => void markAllRead()} className="inline-flex items-center gap-2 rounded-xl border border-[#dfe6df] bg-white px-4 py-2.5 text-xs font-bold text-[#36584d] hover:bg-[#f5f7f3]">
          <CheckCheck size={15} /> Tout marquer comme lu
        </button>
      </header>
      {error && <p role="alert" className="mb-4 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="overflow-hidden rounded-2xl border border-[#e5ebe4] bg-white">
        {loading ? <p className="p-6 text-sm text-[#77857c]">Chargement des notifications…</p>
          : notifications.length === 0 ? <div className="flex flex-col items-center px-6 py-14 text-center"><span className="grid size-12 place-items-center rounded-2xl bg-[#edf4ed] text-[#337165]"><Bell size={21} /></span><h2 className="mt-4 font-bold text-[#193b34]">Aucune notification</h2><p className="mt-1 text-sm text-[#77857c]">Les demandes de visite et les mises à jour importantes s’afficheront ici.</p></div>
            : <ul className="divide-y divide-[#edf0eb]">{notifications.map((notification) => <li key={notification.id}>
              <Link href={notification.data.url || "/dashboard"} onClick={() => void markRead(notification)} className={`flex items-start gap-4 p-5 transition hover:bg-[#f8faf7] ${notification.read_at ? "" : "bg-[#f3f8f3]"}`}>
                <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl bg-white text-[#337165] shadow-sm"><Bell size={17} /></span>
                <span className="min-w-0 flex-1"><span className="flex items-center gap-2 font-bold text-[#193b34]">{notification.data.title}{!notification.read_at && <span className="size-2 rounded-full bg-[#c95243]" />}</span><span className="mt-1 block text-sm leading-6 text-[#64736a]">{notification.data.message}</span><time className="mt-2 block text-[11px] text-[#98a29b]">{new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(notification.created_at))}</time></span>
                <ChevronRight size={17} className="mt-2 shrink-0 text-[#98a29b]" />
              </Link>
            </li>)}</ul>}
      </div>
    </section>
  );
}
