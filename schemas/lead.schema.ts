import { z } from "zod";

export const leadSchema = z.object({
  name: z.string().trim().min(1, "Saisissez le nom du contact.").max(100),
  email: z.union([z.literal(""), z.string().trim().email("Saisissez un e-mail valide.")]),
  phone: z.string().trim(),
  investorCountry: z.string().max(80),
  preferredLanguage: z.string().min(1),
  source: z.string().min(1),
  budget: z.string().refine((value) => Number.isFinite(Number(value)) && Number(value) > 0, "Le budget doit être supérieur à zéro."),
  location: z.string().max(100),
  operation: z.enum(["Vente", "Location", "Indifférent"]),
  category: z.string().min(1),
  objective: z.string().min(1),
  assignedTo: z.string(),
  followUpAt: z.string(),
}).refine((values) => Boolean(values.email || values.phone), {
  message: "Ajoutez une adresse e-mail ou un numéro de téléphone.",
  path: ["email"],
});
