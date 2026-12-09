import { z } from "zod";

export const profileSchema = z.object({
  fullName: z.string().trim().min(1, "Saisissez votre nom complet."),
  email: z.union([z.literal(""), z.string().trim().email("Saisissez un e-mail valide.")]),
  phone: z.string(),
  commune: z.string(),
  agency: z.string(),
  businessId: z.string(),
  searchZones: z.string(),
  paymentPhone: z.string(),
  portfolioDescription: z.string(),
});
