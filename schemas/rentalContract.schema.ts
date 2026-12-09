import { z } from "zod";

const requiredFile = z.custom<FileList>((value) => typeof FileList !== "undefined" && value instanceof FileList && value.length > 0, "Sélectionnez le document requis.");
const positiveInteger = z.string().refine((value) => /^\d+$/.test(value) && Number(value) > 0, "Saisissez un nombre supérieur à zéro.");

export const rentalContractSchema = z.object({
  property_id: z.string().min(1, "Choisissez un bien."),
  property_title: z.string().optional(),
  property_commune: z.string().optional(),
  property_neighborhood: z.string().optional(),
  property_area: z.string().optional(),
  tenant_name: z.string().trim().min(1, "Saisissez le nom du locataire."),
  tenant_email: z.string().trim().email("Saisissez l’e-mail du locataire."),
  landlord_name: z.string().trim().min(1, "Saisissez le nom du bailleur."),
  leased_space_type: z.enum(["entire_home", "room"]),
  leased_space_label: z.string().optional(),
  common_areas: z.string().optional(),
  delivery_route: z.enum(["direct", "agent"]).optional(),
  agent_email: z.union([z.literal(""), z.string().trim().email("Saisissez un e-mail d’agent valide.")]).optional(),
  starts_at: z.string().min(1, "Saisissez la date de début."),
  ends_at: z.string().min(1, "Saisissez la date de fin."),
  rent_amount: positiveInteger,
  security_deposit: z.string().refine((value) => /^\d+$/.test(value), "Saisissez une caution valide."),
  due_day: z.string().refine((value) => /^([1-9]|[12]\d|3[01])$/.test(value), "Choisissez un jour entre 1 et 31."),
  payment_plan: z.enum(["monthly", "installments", "daily_contributions"]),
  contract_document: requiredFile,
  move_in_inventory: requiredFile,
  contract_articles: z.array(z.object({
    title: z.string().trim().min(1, "Saisissez le titre de chaque article."),
    content: z.string().trim().min(1, "Saisissez le contenu de chaque article."),
  })).min(1, "Ajoutez au moins un article.").max(30, "Le contrat ne peut pas dépasser 30 articles."),
}).refine((values) => values.ends_at > values.starts_at, {
  message: "La fin du bail doit être postérieure à son début.",
  path: ["ends_at"],
}).refine((values) => values.leased_space_type !== "room" || Boolean(values.leased_space_label?.trim()), {
  message: "Indiquez la chambre louée.",
  path: ["leased_space_label"],
}).refine((values) => values.delivery_route !== "agent" || Boolean(values.agent_email?.trim()), {
  message: "Saisissez l’adresse e-mail de l’agent.",
  path: ["agent_email"],
}).refine((values) => Number(values.security_deposit) <= Number(values.rent_amount) * 3, {
  message: "La caution ne peut pas dépasser trois mois de loyer.",
  path: ["security_deposit"],
}).refine((values) => values.property_id !== "new" || Boolean(values.property_title?.trim() && values.property_commune?.trim() && values.property_neighborhood?.trim() && values.property_area && Number(values.property_area) > 0), {
  message: "Complétez le titre, la commune, le quartier et la superficie du logement.",
  path: ["property_title"],
});
