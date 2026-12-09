"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, MapPin, Pencil, Ruler } from "lucide-react";
import { fetchProperty, type ApiProperty } from "@/actions/properties";
import PropertyGallery from "@/components/home/contents/PropertyGallery";
import { useAppDispatch } from "@/store/hooks";

const formatPrice = (price: number) => new Intl.NumberFormat("fr-FR").format(price);

export default function DashboardPropertyPage() {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const [property, setProperty] = useState<ApiProperty | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    void dispatch(fetchProperty(id)).unwrap()
      .then((item) => {
        if (active) setProperty(item);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Impossible de charger ce bien.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [dispatch, id]);

  if (loading) {
    return <p className="rounded-xl bg-white p-5 text-sm text-[#77857c]">Chargement du bien…</p>;
  }

  if (!property) {
    return <section className="rounded-2xl border border-red-200 bg-white p-6"><p role="alert" className="text-sm text-red-700">{error || "Ce bien est introuvable ou ne fait pas partie de votre espace."}</p><Link href="/dashboard/biens" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#28675b]"><ArrowLeft size={16}/>Retour à mes biens</Link></section>;
  }

  const photos = (property.photos ?? []).map((photo) => photo.url);

  return (
    <div className="mx-auto max-w-6xl space-y-6 sm:translate-x-1 lg:-translate-x-1">
      <Link href="/dashboard/biens" className="inline-flex items-center gap-2 text-sm font-semibold text-[#426156] hover:text-[#153a34]"><ArrowLeft size={17}/>Retour à mes biens</Link>
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e4eae2] bg-white p-5 sm:flex-row sm:items-center sm:p-7">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.17em] text-[#a17b35]">Détail du bien · {property.status === "published" ? "Publiée" : property.status === "rejected" ? "Refusée" : "En attente de validation"}</p>
          <h1 className="mt-1 text-2xl font-bold text-[#193b34]">{property.title}</h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-[#77857c]"><MapPin size={15}/>{property.neighborhood}, {property.commune}</p>
        </div>
        <Link href={`/dashboard/biens/${property.id}/modifier`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#153a34] px-4 py-3 text-xs font-bold text-white hover:bg-[#24584e]"><Pencil size={15} className="text-[#f4c66a]"/>Modifier le bien</Link>
      </header>
      <div className="grid gap-6 lg:grid-cols-[1.25fr_.75fr]">
        <div className="space-y-6">
          <PropertyGallery images={photos} title={property.title} category={property.category}/>
          <section className="rounded-2xl border border-[#e5eae3] bg-white p-5 sm:p-7">
            <h2 className="font-bold text-[#193b34]">Description</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-6 text-[#718077]">{property.description || "Aucune description renseignée."}</p>
            <h2 className="mt-6 font-bold text-[#193b34]">Accès et équipements</h2>
            <p className="mt-2 text-sm leading-6 text-[#718077]">{[property.access, ...(property.utilities ?? [])].filter(Boolean).join(" · ") || "Aucun détail renseigné."}</p>
          </section>
        </div>
        <aside className="h-fit space-y-5 rounded-2xl border border-[#e5eae3] bg-white p-5 sm:p-7">
          <p className="text-2xl font-bold text-[#153a34]">{formatPrice(Number(property.price))} <span className="text-sm font-semibold text-[#78867e]">FCFA{property.period ? ` / ${property.period}` : ""}</span></p>
          <div className="grid grid-cols-2 gap-3 text-sm text-[#52685d]">
            <Detail label="Opération" value={property.operation}/>
            <Detail label="Type" value={property.category}/>
            <Detail label="Superficie" value={`${property.area} m²`} icon={<Ruler size={14}/>}/>
            {property.bedrooms !== null && property.bedrooms !== undefined && <Detail label="Chambres" value={String(property.bedrooms)}/>}
            {property.living_rooms !== null && property.living_rooms !== undefined && <Detail label="Salons" value={String(property.living_rooms)}/>}
            {property.bathrooms !== null && property.bathrooms !== undefined && <Detail label="Douches" value={String(property.bathrooms)}/>}
          </div>
          <div className="border-t border-[#edf0eb] pt-4">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#849087]">Contact de l’annonce</p>
            <p className="mt-2 text-sm font-semibold text-[#193b34]">{property.agent_name || "Non renseigné"}</p>
            {property.agent_phone && <a href={`tel:${property.agent_phone}`} className="mt-1 inline-block text-sm font-semibold text-[#28675b]">{property.agent_phone}</a>}
          </div>
          {property.review_note && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">Motif : {property.review_note}</p>}
        </aside>
      </div>
    </div>
  );
}

function Detail({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return <div className="rounded-xl bg-[#f4f7f2] p-3"><p className="flex items-center gap-1.5 text-[10px] font-semibold text-[#819087]">{icon}{label}</p><p className="mt-1 text-sm font-bold text-[#193b34]">{value}</p></div>;
}
