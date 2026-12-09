/* eslint-disable react-hooks/incompatible-library */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Check, ImagePlus, UploadCloud, X } from "lucide-react";
import type { DashboardProperty } from "@/data/dashboardProperties";
import { propertySchema } from "@/schemas/property.schema";
import type { PropertyFormValues } from "@/types/property";
import {
  createProperty,
  fetchProperty,
  updateProperty,
  type PropertyPayload,
} from "@/actions/properties";
import { useAppDispatch } from "@/store/hooks";
import { useWorkspaceRole } from "@/components/agents/shared/DashboardShell";
import { readCurrentUser } from "@/data/currentUser";
import type { AuthUser } from "@/actions/auth";

const inputClass =
  "mt-2 w-full rounded-xl border border-[#e2e9e1] bg-[#fbfcfa] px-3.5 py-3 text-sm text-[#193b34] outline-none transition placeholder:text-[#a0aaa3] focus:border-[#8eac9a] focus:bg-white";
const labelClass = "block text-xs font-bold text-[#52645a]";

export default function PropertyForm({ propertyId }: { propertyId?: string }) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const role = useWorkspaceRole();
  const formRef = useRef<HTMLFormElement>(null);
  const form = useForm<PropertyFormValues>({
    resolver: zodResolver(propertySchema),
    defaultValues: {
      category: "Maison",
      operation: "Vente",
      title: "",
      location: "",
      neighborhood: "",
      price: "",
      area: "",
      utilities: "",
      photos: "",
      description: "",
      estimatedMonthlyRent: "",
      occupancyRate: "",
      agentName: "",
      agentPhone: "",
      ownerEmail: "",
    },
  });
  const { reset, setValue } = form;
  const category = form.watch("category") || "Maison";
  const operation = form.watch("operation") || "Vente";
  const [error, setError] = useState("");
  const [creator, setCreator] = useState<AuthUser | null>(null);
  const [saving, setSaving] = useState(false);
  const [loadingProperty, setLoadingProperty] = useState(Boolean(propertyId));
  const [propertyLoaded, setPropertyLoaded] = useState(!propertyId);
  const [selectedPhotos, setSelectedPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<
    { name: string; url: string }[]
  >([]);
  const [isDraggingPhotos, setIsDraggingPhotos] = useState(false);

  useEffect(() => {
    const user = readCurrentUser();
    setCreator(user);
    if (user && role !== "owner") {
      setValue("agentName", `${user.name} ${user.last_name}`.trim());
      setValue("agentPhone", user.phone || "");
    }
  }, [role, setValue]);

  useEffect(() => {
    if (!propertyId) {
      setLoadingProperty(false);
      setPropertyLoaded(true);
      return;
    }

    let active = true;
    setLoadingProperty(true);
    setPropertyLoaded(false);
    void dispatch(fetchProperty(propertyId))
      .unwrap()
      .then((property) => {
        if (!active) return;
        setPropertyLoaded(true);
        reset({
          category: property.category as PropertyFormValues["category"],
          operation: property.operation,
          title: property.title,
          location: property.commune,
          neighborhood: property.neighborhood,
          price: String(property.price),
          period: property.period ?? undefined,
          area: String(property.area),
          bedrooms:
            property.bedrooms === null || property.bedrooms === undefined
              ? ""
              : String(property.bedrooms),
          availableRooms:
            property.available_rooms === null ||
            property.available_rooms === undefined
              ? ""
              : String(property.available_rooms),
          livingRooms:
            property.living_rooms === null ||
            property.living_rooms === undefined
              ? ""
              : String(property.living_rooms),
          bathrooms:
            property.bathrooms === null || property.bathrooms === undefined
              ? ""
              : String(property.bathrooms),
          toilets:
            property.toilets === null || property.toilets === undefined
              ? ""
              : String(property.toilets),
          roomKind: property.room_kind ?? "",
          sanitary: property.sanitary ?? "",
          entrance: property.entrance ?? "",
          kitchen: property.kitchen ?? "",
          furnished:
            property.furnished === null || property.furnished === undefined
              ? "Non"
              : property.furnished
                ? "Oui"
                : "Non",
          fenced: property.fenced ? "Oui" : "Non",
          landTitle: property.land_title ?? "",
          subdivision: property.subdivision ?? "",
          access: property.access ?? "",
          utilities: (property.utilities ?? []).join(", "),
          photos: (property.photos ?? []).map((photo) => photo.url).join("\n"),
          description: property.description ?? "",
          estimatedMonthlyRent:
            property.estimated_monthly_rent === null ||
            property.estimated_monthly_rent === undefined
              ? ""
              : String(property.estimated_monthly_rent),
          occupancyRate:
            property.occupancy_rate === null ||
            property.occupancy_rate === undefined
              ? ""
              : String(property.occupancy_rate),
          agentName: property.agent_name ?? "",
          agentPhone: property.agent_phone ?? "",
          ownerEmail: "",
        });
      })
      .catch((reason: unknown) => {
        if (active)
          setError(
            reason instanceof Error
              ? reason.message
              : "Impossible de charger ce bien.",
          );
      })
      .finally(() => {
        if (active) setLoadingProperty(false);
      });

    return () => {
      active = false;
    };
  }, [dispatch, propertyId, reset]);

  useEffect(() => {
    const previews = selectedPhotos.map((file) => ({
      name: file.name,
      url: URL.createObjectURL(file),
    }));
    setPhotoPreviews(previews);
    return () =>
      previews.forEach((preview) => URL.revokeObjectURL(preview.url));
  }, [selectedPhotos]);

  if (propertyId && !propertyLoaded) {
    return (
      <section className=" rounded-2xl border border-[#e5eae3] bg-white p-6">
        <p className="text-sm text-[#77857c]">
          {loadingProperty
            ? "Chargement du bien…"
            : error ||
              "Ce bien est introuvable ou ne fait pas partie de votre espace."}
        </p>
        <Link
          href="/dashboard/biens"
          className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#28675b]"
        >
          <ArrowLeft size={16} />
          Retour à mes biens
        </Link>
      </section>
    );
  }

  const handleSubmit = async (formElement: HTMLFormElement) => {
    setError("");
    setSaving(true);
    const values = new FormData(formElement);
    const title = String(values.get("title") || "").trim();
    const location = String(values.get("location") || "").trim();
    const neighborhood = String(values.get("neighborhood") || "").trim();
    const price = Number(values.get("price"));
    const area = Number(values.get("area"));
    if (!title || !location || !neighborhood || !price || !area) {
      setError(
        "Remplissez le titre, la commune, le quartier, le prix et la superficie.",
      );
      setSaving(false);
      return;
    }

    const optionalNumber = (name: string) => {
      const value = String(values.get(name) || "");
      return value ? Number(value) : undefined;
    };
    const estimatedMonthlyRent = optionalNumber("estimatedMonthlyRent");
    const occupancyRate = optionalNumber("occupancyRate");
    if (
      estimatedMonthlyRent !== undefined &&
      (!Number.isFinite(estimatedMonthlyRent) || estimatedMonthlyRent <= 0)
    ) {
      setError("Le loyer mensuel potentiel doit être supérieur à zéro.");
      setSaving(false);
      return;
    }
    if (
      occupancyRate !== undefined &&
      (!Number.isFinite(occupancyRate) ||
        occupancyRate < 0 ||
        occupancyRate > 100)
    ) {
      setError("Le taux d’occupation doit être compris entre 0 et 100 %.");
      setSaving(false);
      return;
    }
    const photos = String(values.get("photos") || "")
      .split(/\n|,/)
      .map((url) => url.trim())
      .filter((url) => /^https?:\/\//i.test(url));
    const uploadedFiles = selectedPhotos.filter((file) => file.size > 0);
    if (uploadedFiles.length + photos.length > 6) {
      setError("Ajoutez au maximum 6 photos au total.");
      setSaving(false);
      return;
    }

    let uploadedPhotos: File[];
    try {
      uploadedPhotos = await Promise.all(uploadedFiles.map(compressImage));
    } catch {
      setError(
        "Une des photos ne peut pas être lue. Essayez un autre fichier image.",
      );
      setSaving(false);
      return;
    }

    const property: DashboardProperty = {
      id: crypto.randomUUID(),
      title,
      category,
      operation,
      location,
      neighborhood,
      price,
      period:
        operation === "Location"
          ? String(values.get("period") || "mois")
          : undefined,
      area,
      bedrooms: optionalNumber("bedrooms"),
      availableRooms:
        category === "Chambre" ? optionalNumber("availableRooms") : undefined,
      livingRooms: optionalNumber("livingRooms"),
      bathrooms: optionalNumber("bathrooms"),
      toilets: optionalNumber("toilets"),
      roomKind:
        category === "Chambre"
          ? String(values.get("roomKind") || "")
          : undefined,
      sanitary:
        category === "Chambre"
          ? String(values.get("sanitary") || "")
          : undefined,
      entrance:
        category === "Chambre"
          ? String(values.get("entrance") || "")
          : undefined,
      kitchen:
        category === "Chambre"
          ? String(values.get("kitchen") || "")
          : undefined,
      furnished:
        category === "Chambre" ? values.get("furnished") === "Oui" : undefined,
      fenced: values.get("fenced") === "Oui",
      landTitle:
        category === "Parcelle"
          ? String(values.get("landTitle") || "")
          : undefined,
      subdivision:
        category === "Parcelle"
          ? String(values.get("subdivision") || "")
          : undefined,
      access: String(values.get("access") || ""),
      utilities: String(values.get("utilities") || "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
      description: String(values.get("description") || "").trim(),
      photos,
      agentName: String(values.get("agentName") || "").trim(),
      agentPhone: String(values.get("agentPhone") || "").trim(),
      createdAt: new Date().toISOString(),
      estimatedMonthlyRent,
      occupancyRate,
    };

    try {
      const user = readCurrentUser();
      if (!user?.email)
        throw new Error("Reconnectez-vous avant de soumettre une annonce.");
      const propertyDetails: Partial<PropertyPayload> = {
        title: property.title,
        category: property.category,
        operation: property.operation,
        commune: property.location,
        neighborhood: property.neighborhood,
        price: property.price,
        period: (property.period as "jour" | "mois" | "an" | undefined) ?? null,
        area: property.area,
        bedrooms: property.bedrooms ?? null,
        available_rooms: property.availableRooms ?? null,
        living_rooms: property.livingRooms ?? null,
        bathrooms: property.bathrooms ?? null,
        toilets: property.toilets ?? null,
        room_kind: property.roomKind ?? null,
        sanitary: property.sanitary ?? null,
        entrance: property.entrance ?? null,
        kitchen: property.kitchen ?? null,
        furnished: property.furnished ?? null,
        fenced: property.fenced ?? false,
        land_title: property.landTitle ?? null,
        subdivision: property.subdivision ?? null,
        access: property.access,
        utilities: property.utilities,
        description: property.description,
        estimated_monthly_rent: property.estimatedMonthlyRent ?? null,
        occupancy_rate: property.occupancyRate ?? null,
        agent_name: property.agentName,
        agent_phone: property.agentPhone,
        photos: photos.map((url) => ({ url })),
        photo_files: uploadedPhotos,
      };
      if (propertyId) {
        await dispatch(
          updateProperty({
            id: propertyId,
            changes: { ...propertyDetails, replace_photos: true },
          }),
        ).unwrap();
      } else {
        await dispatch(
          createProperty({
            ...propertyDetails,
            owner_email:
              role === "owner"
                ? user.email
                : String(values.get("ownerEmail") || "").trim() || undefined,
            status: "pending_review",
          } as PropertyPayload),
        ).unwrap();
      }
      router.push("/dashboard/biens");
    } catch (caught) {
      setError(
        typeof caught === "string"
          ? caught
          : "Impossible d’enregistrer ce bien. Vérifiez les informations et réessayez.",
      );
      setSaving(false);
    }
  };

  return (
    <div
      className={`space-y-6 ${propertyId ? "sm:translate-x-1 lg:-translate-x-1" : ""}`}
    >
      <Link
        href="/dashboard/biens"
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#6d7d73] hover:text-[#153a34]"
      >
        <ArrowLeft size={15} />
        Retour à mes biens
      </Link>
      <header>
        <p className="text-[10px] font-bold uppercase tracking-[.17em] text-[#a17b35]">
          {propertyId ? "Modification de l’annonce" : "Nouvelle annonce"}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#193b34] sm:text-3xl">
          {propertyId ? "Modifier le bien" : "Ajouter un bien"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#77857c]">
          {propertyId
            ? "Mettez à jour les informations et les photos de ce bien."
            : "Décrivez le bien et indiquez les informations qui aideront les personnes intéressées. L’annonce sera publiée uniquement après validation par l’administrateur immobilier du site."}
        </p>
      </header>
      {loadingProperty && (
        <p className="rounded-xl bg-white p-5 text-sm text-[#77857c]">
          Chargement du bien…
        </p>
      )}
      {creator && (
        <section className="rounded-2xl border border-[#e4eae2] bg-white p-5 sm:p-6">
          <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#a17b35]">
            Créateur de l’annonce
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-semibold text-[#849087]">
                Nom et prénom
              </p>
              <p className="mt-1 text-sm font-bold text-[#193b34]">
                {creator.name} {creator.last_name}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#849087]">
                Adresse e-mail
              </p>
              <p className="mt-1 break-all text-sm font-bold text-[#193b34]">
                {creator.email}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#849087]">
                Téléphone
              </p>
              <p className="mt-1 text-sm font-bold text-[#193b34]">
                {creator.phone || "Non renseigné dans le profil"}
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs leading-5 text-[#77857c]">
            Ces informations sont associées automatiquement à l’annonce depuis
            votre compte.
          </p>
        </section>
      )}
      <form
        ref={formRef}
        onSubmit={form.handleSubmit(
          async () => {
            if (formRef.current) await handleSubmit(formRef.current);
          },
          (errors) =>
            setError(
              Object.values(errors)[0]?.message ||
                "Vérifiez les champs du formulaire.",
            ),
        )}
        className="space-y-6"
      >
        <FormSection
          title="Informations générales"
          description="Le type de bien, sa localisation et son prix."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type de bien">
              <select className={inputClass} {...form.register("category")}>
                <option>Maison</option>
                <option>Appartement</option>
                <option>Chambre</option>
                <option>Parcelle</option>
              </select>
            </Field>
            <Field label="Opération">
              <select className={inputClass} {...form.register("operation")}>
                <option>Vente</option>
                <option>Location</option>
              </select>
            </Field>
            <Field label="Titre de l’annonce">
              <input
                className={inputClass}
                {...form.register("title")}
                placeholder="Ex. Maison familiale avec cour"
              />
            </Field>
            <Field label="Commune">
              <input
                className={inputClass}
                {...form.register("location")}
                placeholder="Ex. Cotonou"
              />
            </Field>
            <Field label="Quartier">
              <input
                className={inputClass}
                {...form.register("neighborhood")}
                placeholder="Ex. Fidjrossè"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Prix (FCFA)">
                <input
                  className={inputClass}
                  {...form.register("price")}
                  type="number"
                  min="1"
                  placeholder="Ex. 250000"
                />
              </Field>
              {operation === "Location" && (
                <Field label="Période">
                  <select className={inputClass} {...form.register("period")}>
                    <option value="mois">Par mois</option>
                    <option value="jour">Par jour</option>
                    <option value="an">Par an</option>
                  </select>
                </Field>
              )}
            </div>
            <Field label="Superficie (m²)">
              <input
                className={inputClass}
                {...form.register("area")}
                type="number"
                min="1"
                placeholder="Ex. 120"
              />
            </Field>
          </div>
        </FormSection>

        {category !== "Parcelle" && (
          <FormSection
            title={
              category === "Chambre"
                ? "Détails de la chambre"
                : "Pièces et équipements"
            }
            description="Précisez le nombre de pièces et les équipements disponibles."
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {category === "Chambre" && (
                <Field label="Type de chambre">
                  <select className={inputClass} {...form.register("roomKind")}>
                    <option>Chambre ordinaire</option>
                    <option>Chambre-salon ordinaire</option>
                    <option>Chambre-salon sanitaire</option>
                    <option>Studio</option>
                    <option>Chambre en colocation</option>
                  </select>
                </Field>
              )}
              {category === "Chambre" && (
                <Field label="Nombre de chambres disponibles">
                  <input
                    className={inputClass}
                    {...form.register("availableRooms")}
                    type="number"
                    min="1"
                    placeholder="Ex. 2"
                  />
                </Field>
              )}
              {category !== "Chambre" && (
                <Field label="Nombre de chambres">
                  <input
                    className={inputClass}
                    {...form.register("bedrooms")}
                    type="number"
                    min="0"
                    placeholder="Ex. 3"
                  />
                </Field>
              )}
              {category === "Chambre" && (
                <Field label="Chambre meublée ?">
                  <select
                    className={inputClass}
                    {...form.register("furnished")}
                  >
                    <option>Non</option>
                    <option>Oui</option>
                  </select>
                </Field>
              )}
              <Field label="Salons">
                <input
                  className={inputClass}
                  {...form.register("livingRooms")}
                  type="number"
                  min="0"
                  placeholder="Ex. 1"
                />
              </Field>
              <Field label="Douches / sanitaires">
                <input
                  className={inputClass}
                  {...form.register("bathrooms")}
                  type="number"
                  min="0"
                  placeholder="Ex. 2"
                />
              </Field>
              <Field label="Toilettes (WC)">
                <input
                  className={inputClass}
                  {...form.register("toilets")}
                  type="number"
                  min="0"
                  placeholder="Ex. 2"
                />
              </Field>
              {category === "Chambre" && (
                <Field label="Sanitaire">
                  <select className={inputClass} {...form.register("sanitary")}>
                    <option>Sanitaire privé</option>
                    <option>Sanitaire partagé</option>
                    <option>Sans sanitaire</option>
                  </select>
                </Field>
              )}
              {category === "Chambre" && (
                <Field label="Entrée">
                  <select className={inputClass} {...form.register("entrance")}>
                    <option>Entrée indépendante</option>
                    <option>Entrée commune</option>
                  </select>
                </Field>
              )}
              {category === "Chambre" && (
                <Field label="Cuisine">
                  <select className={inputClass} {...form.register("kitchen")}>
                    <option>Cuisine privée</option>
                    <option>Cuisine partagée</option>
                    <option>Sans cuisine</option>
                  </select>
                </Field>
              )}
            </div>
          </FormSection>
        )}

        {category === "Parcelle" && (
          <FormSection
            title="Informations foncières"
            description="Ajoutez les détails utiles sur le terrain."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Titre foncier">
                <select className={inputClass} {...form.register("landTitle")}>
                  <option>Non renseigné</option>
                  <option>Disponible</option>
                  <option>En cours</option>
                  <option>Non disponible</option>
                </select>
              </Field>
              <Field label="Lotissement">
                <select
                  className={inputClass}
                  {...form.register("subdivision")}
                >
                  <option>Non renseigné</option>
                  <option>Lotie</option>
                  <option>En cours</option>
                  <option>Non lotie</option>
                </select>
              </Field>
              <Field label="Accès à la voie">
                <input
                  className={inputClass}
                  {...form.register("access")}
                  placeholder="Ex. Voie accessible en voiture"
                />
              </Field>
            </div>
          </FormSection>
        )}

        <FormSection
          title="État et services"
          description="Donnez des précisions sur l’accès, la clôture et les services proches."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Bien clôturé ?">
              <select className={inputClass} {...form.register("fenced")}>
                <option>Non</option>
                <option>Oui</option>
              </select>
            </Field>
            {category !== "Parcelle" && (
              <Field label="Accès / voie">
                <input
                  className={inputClass}
                  {...form.register("access")}
                  placeholder="Ex. Voie bitumée"
                />
              </Field>
            )}
            <Field label="Services / équipements">
              <input
                className={inputClass}
                {...form.register("utilities")}
                placeholder="Séparez par des virgules : Eau, électricité, parking"
              />
            </Field>
          </div>
        </FormSection>

        <FormSection
          title="Photos et description"
          description="Ajoutez des photos hébergées en ligne et décrivez le bien."
        >
          <div>
            <p className={labelClass}>
              Photos du bien{" "}
              <span className="font-normal text-[#89958d]">· 6 maximum</span>
            </p>
            <label
              htmlFor="property-photos"
              onDragOver={(event) => {
                event.preventDefault();
                setIsDraggingPhotos(true);
              }}
              onDragLeave={() => setIsDraggingPhotos(false)}
              onDrop={(event) => {
                event.preventDefault();
                setIsDraggingPhotos(false);
                setSelectedPhotos(
                  Array.from(event.dataTransfer.files).filter((file) =>
                    file.type.startsWith("image/"),
                  ),
                );
              }}
              className={`mt-2 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-8 text-center transition sm:py-10 ${isDraggingPhotos ? "border-[#28675b] bg-[#eaf3ec]" : "border-[#cedbd0] bg-[linear-gradient(135deg,#fbfdf9,#f1f6f0)] hover:border-[#86a996] hover:bg-[#f2f7f1]"}`}
            >
              <input
                id="property-photos"
                className="sr-only"
                type="file"
                accept="image/*"
                multiple
                onChange={(event) =>
                  setSelectedPhotos(Array.from(event.target.files ?? []))
                }
              />
              <span className="grid size-14 place-items-center rounded-2xl bg-white text-[#28675b] shadow-sm ring-1 ring-[#e1eae1]">
                <UploadCloud size={25} />
              </span>
              <span className="mt-4 text-sm font-bold text-[#24483d]">
                Glissez vos images ici
              </span>
              <span className="mt-1 text-xs text-[#7f8e84]">
                ou{" "}
                <span className="font-bold text-[#28675b] underline underline-offset-2">
                  parcourez vos fichiers
                </span>
              </span>
              <span className="mt-3 rounded-full bg-white/80 px-3 py-1.5 text-[10px] font-medium text-[#8a978e]">
                JPG, PNG ou WEBP · photos compressées et enregistrées avec
                l’annonce
              </span>
            </label>
            <div className="mt-2 flex items-center justify-between text-[10px] text-[#89958d]">
              <span>
                Les images sélectionnées seront envoyées avec l’annonce.
              </span>
              <span className="font-bold text-[#52645a]">
                {selectedPhotos.length} / 6
              </span>
            </div>
          </div>
          {photoPreviews.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {photoPreviews.map((photo, index) => (
                <div
                  key={`${photo.name}-${photo.url}`}
                  className="group relative overflow-hidden rounded-2xl border border-[#e5eae3] bg-white shadow-sm"
                >
                  <div
                    className="h-32 bg-cover bg-center"
                    style={{ backgroundImage: `url('${photo.url}')` }}
                  />
                  <p className="truncate px-3 py-2 text-[10px] font-semibold text-[#64736a]">
                    {photo.name}
                  </p>
                  <button
                    type="button"
                    aria-label={`Retirer ${photo.name}`}
                    onClick={() =>
                      setSelectedPhotos((current) =>
                        current.filter(
                          (_, currentIndex) => currentIndex !== index,
                        ),
                      )
                    }
                    className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-white/95 text-[#75584f] shadow transition hover:bg-[#fff0ed]"
                  >
                    <X size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <Field label="Ou coller des liens de photos (un par ligne)">
            <textarea
              className={`${inputClass} min-h-24 resize-y`}
              {...form.register("photos")}
              placeholder="https://exemple.com/photo-1.jpg\nhttps://exemple.com/photo-2.jpg"
            />
          </Field>
          <Field label="Description">
            <textarea
              className={`${inputClass} min-h-32 resize-y`}
              {...form.register("description")}
              placeholder="Décrivez les pièces, l’état du bien et les éléments importants…"
            />
          </Field>
        </FormSection>

        {operation === "Vente" && (
          <FormSection
            title="Potentiel d’investissement"
            description="Ces estimations facultatives enrichissent l’analyse locative et le matching investisseur. Elles ne constituent pas une garantie de rendement."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Loyer mensuel potentiel (FCFA)">
                <input
                  className={inputClass}
                  {...form.register("estimatedMonthlyRent")}
                  type="number"
                  min="1"
                  placeholder="Ex. 450000"
                />
              </Field>
              <Field label="Taux d’occupation estimé (%)">
                <input
                  className={inputClass}
                  {...form.register("occupancyRate")}
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  placeholder="Ex. 90"
                />
              </Field>
            </div>
          </FormSection>
        )}

        <FormSection
          title="Contact et validation"
          description={
            propertyId
              ? "Modifiez les coordonnées visibles sur l’annonce."
              : "Après l’envoi, seul l’administrateur immobilier du site pourra valider et publier l’annonce."
          }
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nom de l’agent / contact">
              <input
                className={inputClass}
                {...form.register("agentName")}
                placeholder="Nom et prénom"
              />
            </Field>
            <Field label="Téléphone">
              <input
                className={inputClass}
                {...form.register("agentPhone")}
                type="tel"
                placeholder="Ex. +229 01 00 00 00 00"
              />
            </Field>
            {!propertyId && role !== "owner" && (
              <Field label="E-mail du bailleur (facultatif)">
                <input
                  className={inputClass}
                  {...form.register("ownerEmail")}
                  type="email"
                  placeholder="bailleur@exemple.com"
                />
              </Field>
            )}
          </div>
        </FormSection>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        <div className="flex flex-col-reverse justify-end gap-3 border-t border-[#e5eae3] pt-5 sm:flex-row">
          <Link
            href="/dashboard/biens"
            className="rounded-xl border border-[#dce5dc] px-5 py-3 text-center text-xs font-bold text-[#53645a]"
          >
            Annuler
          </Link>
          <button
            type="submit"
            disabled={saving || loadingProperty}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#153a34] px-6 py-3 text-xs font-bold text-white hover:bg-[#24584e] disabled:cursor-wait disabled:opacity-70"
          >
            <Check size={15} className="text-[#f4c66a]" />
            {saving
              ? "Enregistrement…"
              : propertyId
                ? "Enregistrer les modifications"
                : "Enregistrer le bien"}
          </button>
        </div>
        <p className="flex items-center gap-2 text-[11px] leading-5 text-[#8b978f]">
          <ImagePlus size={15} />
          Vous pouvez importer des fichiers ou coller des liens publics. Les
          photos importées sont enregistrées avec le bien.
        </p>
      </form>
    </div>
  );
}

function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-5 rounded-2xl border border-[#e5eae3] bg-white p-5 sm:p-7">
      <div>
        <h2 className="font-bold text-[#193b34]">{title}</h2>
        <p className="mt-1 text-xs text-[#849087]">{description}</p>
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className={labelClass}>
      {label}
      {children}
    </label>
  );
}

async function compressImage(file: File): Promise<File> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1440 / image.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas indisponible");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) =>
        result ? resolve(result) : reject(new Error("Image invalide")),
      "image/jpeg",
      0.76,
    );
  });
  return new File(
    [blob],
    `${file.name.replace(/\.[^.]+$/, "") || "photo"}.jpg`,
    { type: "image/jpeg" },
  );
}
