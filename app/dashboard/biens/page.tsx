"use client";

import Link from "next/link";
import { useEffect } from "react";
import {
  ArrowRight,
  Building2,
  Eye,
  MapPin,
  Pencil,
  Plus,
  Ruler,
  Trash2,
} from "lucide-react";
import { useWorkspaceRole } from "@/components/agents/shared/DashboardShell";
import {
  fetchProperties,
  deleteProperty as deletePropertyAction,
  reviewProperty as reviewPropertyAction,
} from "@/actions/properties";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { readCurrentUser } from "@/data/currentUser";
import { toDashboardProperty } from "@/data/propertyDisplay";

const formatPrice = (price: number) =>
  new Intl.NumberFormat("fr-FR").format(price);

export default function PropertiesPage() {
  const role = useWorkspaceRole();
  const dispatch = useAppDispatch();
  const serverProperties = useAppSelector((state) =>
    state.properties.items.map(toDashboardProperty),
  );
  const propertyError = useAppSelector((state) => state.properties.error);
  const allProperties = serverProperties;

  useEffect(() => {
    const user = readCurrentUser();
    if (user?.email) void dispatch(fetchProperties({ per_page: 100, workspace: 1 }));
  }, [dispatch, role]);

  const removeProperty = async (id: string) => {
    await dispatch(deletePropertyAction(id)).unwrap();
  };

  const review = async (id: string, decision: "approved" | "rejected") => {
    if (role !== "agent") return;
    const user = readCurrentUser();
    if (!user?.email) return;
    await dispatch(reviewPropertyAction({ id, decision })).unwrap();
  };

  const title = role === "agent" ? "Mes biens et annonces à valider" : role === "broker" ? "Biens confiés" : "Mes biens";

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e4eae2] bg-white p-5 sm:flex-row sm:items-center sm:p-7">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.17em] text-[#a17b35]">
            Gestion du portefeuille
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#193b34]">{title}</h1>
          <p className="mt-2 text-sm text-[#77857c]">
            {allProperties.length} bien{allProperties.length > 1 ? "s" : ""}{" "}
            enregistré{allProperties.length > 1 ? "s" : ""}
          </p>
        </div>
        <Link
          href="/dashboard/biens/nouveau"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#153a34] px-4 py-3 text-xs font-bold text-white hover:bg-[#24584e]"
        >
          <Plus size={16} className="text-[#f4c66a]" />
          Ajouter un bien
        </Link>
      </header>
     
      {propertyError && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          {propertyError}
        </p>
      )}
      {allProperties.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-[#d9e2d9] bg-white px-5 py-14 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#f2f5f1] text-[#50796b]">
            <Building2 size={24} />
          </span>
          <h2 className="mt-4 text-lg font-bold text-[#193b34]">
            {role === "agent" ? "Aucune annonce à valider" : "Aucun bien ajouté"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#849087]">
            {role === "agent" ? "Les nouvelles annonces des propriétaires et démarcheurs apparaîtront ici avant leur publication." : "Créez votre première annonce pour la voir apparaître dans cette liste."}
          </p>
          <Link
            href="/dashboard/biens/nouveau"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#153a34] px-4 py-3 text-xs font-bold text-white"
          >
            Créer une annonce <ArrowRight size={15} />
          </Link>
        </section>
      ) : (
        <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {allProperties.map((property) => (
            <article
              key={property.id}
              className="overflow-hidden rounded-2xl border border-[#e5eae3] bg-white shadow-sm"
            >
              <div
                className="relative h-48 bg-[#e9eee8] bg-cover bg-center"
                style={{
                  backgroundImage: property.photos[0]
                    ? `url('${property.photos[0]}')`
                    : undefined,
                }}
              >
                <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-bold text-[#315c4f]">
                  {property.operation} · {property.category}
                </span>
                <span className="absolute right-3 top-3 rounded-full bg-[#153a34]/90 px-3 py-1.5 text-[10px] font-bold text-white">
                  {property.photos.length} photo
                  {property.photos.length > 1 ? "s" : ""}
                </span>
                {property.status && <span className={`absolute bottom-3 left-3 rounded-full px-3 py-1.5 text-[10px] font-bold ${property.status === "published" ? "bg-emerald-100 text-emerald-800" : property.status === "rejected" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-900"}`}>{property.status === "published" ? "Publiée" : property.status === "rejected" ? "Refusée" : "En attente de validation"}</span>}
              </div>
              <div className="p-5">
                <p className="flex items-center gap-1.5 text-xs text-[#829087]">
                  <MapPin size={14} />
                  {property.neighborhood}, {property.location}
                </p>
                <h2 className="mt-2 text-base font-bold text-[#193b34]">
                  {property.title}
                </h2>
                <p className="mt-3 text-lg font-bold text-[#153a34]">
                  {formatPrice(property.price)}{" "}
                  <span className="text-xs font-semibold text-[#78867e]">
                    FCFA{property.period ? ` / ${property.period}` : ""}
                  </span>
                </p>
                {property.estimatedMonthlyRent && (
                  <div className="mt-3 rounded-xl bg-[#f5f8f3] px-3 py-2.5">
                    <p className="text-[10px] font-semibold text-[#78867e]">
                      Loyer potentiel :{" "}
                      {formatPrice(property.estimatedMonthlyRent)} FCFA / mois
                    </p>
                    {property.occupancyRate !== undefined &&
                      property.operation === "Vente" && (
                        <p className="mt-1 text-[10px] font-bold text-[#28675b]">
                          Rendement brut estimé :{" "}
                          {(
                            ((property.estimatedMonthlyRent *
                              12 *
                              property.occupancyRate) /
                              100 /
                              property.price) *
                            100
                          ).toFixed(1)}{" "}
                          % · occupation {property.occupancyRate} %
                        </p>
                      )}
                  </div>
                )}
                <div className="mt-4 flex flex-wrap gap-3 border-t border-[#edf0eb] pt-4 text-[11px] font-medium text-[#64736a]">
                  <span className="inline-flex items-center gap-1">
                    <Ruler size={14} />
                    {property.area} m²
                  </span>
                  {property.bedrooms !== undefined && (
                    <span>
                      {property.bedrooms} chambre
                      {property.bedrooms > 1 ? "s" : ""}
                    </span>
                  )}
                  {property.availableRooms !== undefined && (
                    <span>
                      {property.availableRooms} disponible
                      {property.availableRooms > 1 ? "s" : ""}
                    </span>
                  )}
                  {property.bathrooms !== undefined && (
                    <span>
                      {property.bathrooms} douche
                      {property.bathrooms > 1 ? "s" : ""}
                    </span>
                  )}
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {property.roomKind && (
                    <DetailTag>{property.roomKind}</DetailTag>
                  )}
                  {property.sanitary && (
                    <DetailTag>{property.sanitary}</DetailTag>
                  )}
                  {property.entrance && (
                    <DetailTag>{property.entrance}</DetailTag>
                  )}
                  {property.kitchen && (
                    <DetailTag>{property.kitchen}</DetailTag>
                  )}
                  {property.furnished && <DetailTag>Meublée</DetailTag>}
                  {property.fenced && <DetailTag>Clôturé</DetailTag>}
                  {property.landTitle && (
                    <DetailTag>Titre : {property.landTitle}</DetailTag>
                  )}
                  {property.subdivision && (
                    <DetailTag>{property.subdivision}</DetailTag>
                  )}
                  {property.access && <DetailTag>{property.access}</DetailTag>}
                  {property.utilities.map((utility) => (
                    <DetailTag key={utility}>{utility}</DetailTag>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#edf0eb] pt-4">
                  <span className="min-w-0 text-[11px] text-[#87928b]">
                    {property.agentName || "Contact non renseigné"}
                    {property.agentPhone && (
                      <a
                        href={`tel:${property.agentPhone}`}
                        className="ml-2 font-semibold text-[#28675b]"
                      >
                        {property.agentPhone}
                      </a>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeProperty(property.id)}
                    aria-label={`Supprimer ${property.title}`}
                    className="grid size-9 shrink-0 place-items-center rounded-lg text-[#a37164] hover:bg-[#fbefec]"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                {property.status === "pending_review" && role === "agent" && (
                  <div className="mt-3 rounded-xl border border-[#f0dfb5] bg-[#fffaf0] p-3">
                    <p className="text-[11px] leading-5 text-[#78653e]">
                      Vérifiez les informations et les photos. Votre validation publiera cette annonce sur le site.
                    </p>
                    <div className="mt-2 flex gap-2">
                      <button type="button" onClick={() => void review(property.id, "approved")} className="rounded-lg bg-[#153a34] px-3 py-2 text-[10px] font-bold text-white">Valider et publier</button>
                      <button type="button" onClick={() => void review(property.id, "rejected")} className="rounded-lg border border-[#eadbd7] px-3 py-2 text-[10px] font-bold text-[#8b5147]">Refuser</button>
                    </div>
                  </div>
                )}
                {property.status === "pending_review" && role !== "agent" && (
                  <p className="mt-3 rounded-xl border border-[#f0dfb5] bg-[#fffaf0] p-3 text-[11px] leading-5 text-[#78653e]">
                    Cette annonce sera visible sur le site après validation par l’administrateur immobilier.
                  </p>
                )}
                {property.status === "rejected" && property.reviewNote && <p className="mt-3 rounded-xl bg-red-50 p-3 text-xs text-red-700">Motif : {property.reviewNote}</p>}
                {property.description && (
                  <p className="mt-3 line-clamp-3 text-xs leading-5 text-[#77857c]">
                    {property.description}
                  </p>
                )}
                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#edf0eb] pt-4">
                  <Link href={`/dashboard/biens/${property.id}`} className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#dce5dc] px-3 py-2.5 text-xs font-bold text-[#426156] hover:bg-[#f5f8f3]"><Eye size={14}/>Voir</Link>
                  <Link href={`/dashboard/biens/${property.id}/modifier`} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#153a34] px-3 py-2.5 text-xs font-bold text-white hover:bg-[#24584e]"><Pencil size={14}/>Modifier</Link>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}

function DetailTag({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-[#f1f5f0] px-2.5 py-1 text-[10px] font-semibold text-[#617168]">
      {children}
    </span>
  );
}
